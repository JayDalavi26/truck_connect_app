package com.truckconnect.booking;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.truckconnect.booking.BookingDtos.*;
import com.truckconnect.common.ApiException;
import com.truckconnect.geo.CityDirectory;
import com.truckconnect.geo.GeoPoint;
import com.truckconnect.kyc.KycStatus;
import com.truckconnect.payment.Payment;
import com.truckconnect.payment.PaymentRepository;
import com.truckconnect.payment.PaymentType;
import com.truckconnect.pricing.FareBreakdown;
import com.truckconnect.pricing.FareService;
import com.truckconnect.security.AuthUser;
import com.truckconnect.truck.FleetStatus;
import com.truckconnect.truck.Truck;
import com.truckconnect.truck.TruckRepository;
import com.truckconnect.truck.TruckService;
import com.truckconnect.user.Role;
import com.truckconnect.user.UserRepository;
import jakarta.persistence.EntityManager;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BookingService {
    public static final double DISPATCH_RADIUS_KM = 10;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Set<String> CARGO = Set.of("Industrial Machinery", "Electronics", "Furniture & Household",
        "Agricultural Produce", "FMCG & Retail", "Construction Material", "Pharmaceuticals", "Textiles",
        "Other");
    private final BookingRepository bookings;
    private final TruckRepository trucks;
    private final UserRepository users;
    private final PaymentRepository payments;
    private final FareService fares;
    private final BookingSchedule schedule;
    private final ObjectMapper mapper;
    private final Clock clock;
    private final EntityManager entityManager;

    @Transactional
    public BookingDetail create(AuthUser caller, CreateBookingRequest req, String idempotencyKey) {
        if (caller.role() != Role.CUSTOMER) throw ApiException.forbidden("Only customers can book trucks.");
        if (idempotencyKey != null && !idempotencyKey.matches("[A-Za-z0-9._:-]{1,100}"))
            throw ApiException.badRequest("Idempotency-Key must be 1–100 letters, digits, dots, underscores, colons or hyphens.");
        // Serialise retries by customer, even when two requests select different trucks.
        users.lockById(caller.id()).orElseThrow(() -> ApiException.notFound("Customer not found."));
        String hash = fingerprint(req);
        if (idempotencyKey != null) {
            Booking existing = bookings.findByCustomerIdAndIdempotencyKey(caller.id(), idempotencyKey).orElse(null);
            if (existing != null) {
                if (!hash.equals(existing.getRequestHash()))
                    throw ApiException.conflict("This Idempotency-Key was already used with a different request.");
                return detail(existing, caller);
            }
        }
        int km = GeoPoint.routeKm(req.pickup(), req.destination(), req.pickupLocation(), req.destinationLocation());
        var window = schedule.validate(req.pickupDate(), req.pickupWindowStart(), req.pickupWindowEnd(), km);
        validateCargo(req.goodsCategory());

        Truck truck = trucks.findById(req.truckId()).orElseThrow(() -> ApiException.notFound("Truck not found."));
        validateTruck(truck, req.weightTons());
        if (req.truckCategory() != null && !req.truckCategory().equals("Any") && !req.truckCategory().equals(truck.getCategory()))
            throw ApiException.badRequest("Choose a quote matching your required vehicle category.");
        if (req.pickupLocation() != null && !nearby(truck, req.pickupLocation()))
            throw ApiException.conflict("The quoted truck no longer has a recent location within 10 km. Search again.");
        if (!schedule.available(truck.getId(), truck.getDriver().getId(), null, window))
            throw ApiException.conflict("The truck or driver has an overlapping reservation.");

        FareBreakdown f = fares.calculate(truck.getRatePerKm(), truck.getCapacityTons(), km);

        Booking b = new Booking();
        b.setReference("TC-" + bookings.nextReferenceNumber());
        b.setCustomer(users.getReferenceById(caller.id()));
        b.setTruck(truck);
        b.setDriver(truck.getDriver());
        b.setQuotedTruck(truck);
        if (req.pickupLocation() != null) {
            b.setBroadcast(true);
            b.setTruck(null);
            b.setDriver(null);
            b.setRequestedCategory("Any".equals(req.truckCategory()) ? null : req.truckCategory());
            b.setPickupLat(req.pickupLocation().lat());
            b.setPickupLng(req.pickupLocation().lng());
            b.setDestinationLat(req.destinationLocation().lat());
            b.setDestinationLng(req.destinationLocation().lng());
        }
        b.setPickupCity(req.pickup());
        b.setDestinationCity(req.destination());
        b.setPickupDate(req.pickupDate());
        b.setGoodsCategory(req.goodsCategory());
        b.setWeightTons(req.weightTons());
        b.setGoodsValue(req.goodsValue());
        b.setNotes(req.notes());
        b.setPickupWindowStart(req.pickupWindowStart());
        b.setPickupWindowEnd(req.pickupWindowEnd());
        b.setIdempotencyKey(idempotencyKey);
        b.setRequestHash(hash);
        b.setDistanceKm(km);
        b.setBaseFare(f.baseFare());
        b.setRatePerKm(f.ratePerKm());
        b.setDistanceCharge(f.distanceCharge());
        b.setLoadingCharge(f.loading());
        b.setTollCharge(f.toll());
        b.setAdditionalCharge(f.additional());
        b.setTotalFare(f.total());
        b.setAdvanceAmount(f.advance());
        b.setRemainingAmount(f.remaining());
        transition(b, BookingStatus.REQUESTED);
        bookings.saveAndFlush(b);
        return detail(b, caller);
    }

    @Transactional
    public BookingDetail payAdvance(AuthUser caller, String reference) {
        Booking b = locked(reference, caller, false);
        if (payments.existsByBookingIdAndType(b.getId(), PaymentType.ADVANCE)) return detail(b, caller);
        if (b.getStatus() != BookingStatus.ACCEPTED)
            throw ApiException.conflict("The driver must accept before a simulated advance can be recorded.");
        recheck(b);

        Payment p = new Payment();
        p.setBooking(b);
        p.setType(PaymentType.ADVANCE);
        p.setAmount(b.getAdvanceAmount());
        p.setStatus("SIMULATED");
        p.setProviderRef("SIM-ADV-" + reference);
        payments.save(p);

        b.setDeliveryCode(newCode());
        if (b.isBroadcast()) {
            do { b.setPickupCode(newCode()); } while (b.getPickupCode().equals(b.getDeliveryCode()));
        }
        transition(b, BookingStatus.CONFIRMED);
        return detail(b, caller);
    }

    @Transactional
    public BookingDetail load(String reference, AuthUser caller) {
        Booking b = find(reference);
        boolean allowed = caller.role() == Role.ADMIN
            || b.getCustomer().getId().equals(caller.id())
            || (b.getDriver() != null && b.getDriver().getId().equals(caller.id()));
        if (!allowed) throw ApiException.forbidden("You don’t have access to this booking.");
        // Imported active bookings have no historical code. Issue one under the same resource locks.
        if (caller.role() != Role.DRIVER && b.getDeliveryCode() == null
            && b.getStatus() != BookingStatus.DELIVERED && b.getStatus() != BookingStatus.CANCELLED
            && payments.existsByBookingIdAndType(b.getId(), PaymentType.ADVANCE)) {
            b = lockResources(reference);
            if (b.getDeliveryCode() == null) b.setDeliveryCode(newCode());
        }
        return detail(b, caller);
    }

    @Transactional
    public BookingDetail accept(AuthUser caller, String reference) {
        requireDriver(caller);
        Booking initial = find(reference);
        if (initial.isBroadcast()) {
            users.lockById(caller.id()).orElseThrow(() -> ApiException.notFound("Driver not found."));
            Truck candidate = trucks.findByDriverId(caller.id())
                .orElseThrow(() -> ApiException.conflict("An assigned truck is required to accept."));
            candidate = trucks.lockById(candidate.getId()).orElseThrow();
            entityManager.refresh(candidate);
            entityManager.refresh(candidate.getDriver());
            // This row is the shared mutex across every competing driver.
            Booking b = bookings.lockByReference(reference).orElseThrow();
            entityManager.refresh(b);
            if (b.getStatus() == BookingStatus.ACCEPTED && b.getDriver().getId().equals(caller.id()))
                return detail(b, caller);
            if (b.getStatus() != BookingStatus.REQUESTED)
                throw ApiException.conflict("Another driver already accepted, or this request is no longer available.");
            if (!eligible(b, candidate))
                throw ApiException.conflict("This request is no longer eligible for your location, vehicle or schedule.");
            b.setTruck(candidate);
            b.setDriver(candidate.getDriver());
            transition(b, BookingStatus.ACCEPTED);
            return detail(b, caller);
        }
        Booking b = locked(reference, caller, true);
        if (b.getStatus() == BookingStatus.ACCEPTED) return detail(b, caller);
        if (b.getStatus() != BookingStatus.REQUESTED)
            throw ApiException.conflict("Only a requested booking can be accepted.");
        recheck(b);
        transition(b, BookingStatus.ACCEPTED);
        return detail(b, caller);
    }

    @Transactional
    public BookingDetail reject(AuthUser caller, String reference) {
        requireDriver(caller);
        if (find(reference).isBroadcast()) {
            Booking b = bookings.lockByReference(reference).orElseThrow();
            entityManager.refresh(b);
            if (b.getStatus() != BookingStatus.REQUESTED)
                throw ApiException.conflict("This request is no longer available.");
            if (!b.getDeclinedDriverIds().contains(caller.id())) {
                Truck candidate = trucks.findByDriverId(caller.id())
                    .orElseThrow(() -> ApiException.conflict("An assigned truck is required."));
                if (!eligible(b, candidate)) throw ApiException.conflict("This request is not available to you.");
                b.getDeclinedDriverIds().add(caller.id());
            }
            return detail(b, caller);
        }
        Booking b = locked(reference, caller, true);
        if (b.getStatus() == BookingStatus.CANCELLED) return detail(b, caller);
        if (b.getStatus() != BookingStatus.REQUESTED)
            throw ApiException.conflict("Only pending requests can be rejected.");
        transition(b, BookingStatus.CANCELLED);
        return detail(b, caller);
    }

    @Transactional
    public BookingDetail cancel(AuthUser caller, String reference) {
        Booking b = locked(reference, caller, false);
        if (b.getStatus() == BookingStatus.CANCELLED) return detail(b, caller);
        if (payments.existsByBookingIdAndType(b.getId(), PaymentType.ADVANCE)
            || (b.getStatus() != BookingStatus.REQUESTED && b.getStatus() != BookingStatus.ACCEPTED))
            throw ApiException.conflict("Cancellation is only available before the simulated advance. No refunds are simulated.");
        transition(b, BookingStatus.CANCELLED);
        return detail(b, caller);
    }

    @Transactional(noRollbackFor = DeliveryCodeException.class)
    public BookingDetail progress(AuthUser caller, String reference, ProgressRequest req) {
        Booking b = locked(reference, caller, true);
        BookingStatus desired = java.util.Arrays.stream(BookingStatus.values())
            .filter(s -> s.label().equals(req.status())).findFirst()
            .orElseThrow(() -> ApiException.badRequest("Unknown booking status."));
        if (b.getStatus() == desired) return detail(b, caller);
        BookingStatus next = switch (b.getStatus()) {
            case CONFIRMED -> BookingStatus.AT_PICKUP;
            case AT_PICKUP -> BookingStatus.LOADING;
            case LOADING -> BookingStatus.IN_TRANSIT;
            case IN_TRANSIT -> BookingStatus.AT_DROPOFF;
            case AT_DROPOFF -> BookingStatus.DELIVERED;
            default -> null;
        };
        if (desired != next) throw ApiException.conflict("Follow the pickup, loading, transit and dropoff sequence.");
        if (!payments.existsByBookingIdAndType(b.getId(), PaymentType.ADVANCE))
            throw ApiException.conflict("The simulated advance is required before pickup.");
        if (b.getStatus() == BookingStatus.CONFIRMED) {
            Instant start = schedule.window(b.getPickupDate(), b.getPickupWindowStart(), b.getPickupWindowEnd(),
                b.getDistanceKm()).start();
            if (clock.instant().isBefore(start))
                throw ApiException.conflict("Pickup progress cannot begin before the scheduled pickup window.");
            if (!schedule.available(b.getTruck().getId(), b.getDriver().getId(), b.getId(),
                new BookingSchedule.Window(clock.instant(), clock.instant().plusSeconds(120))))
                throw ApiException.conflict("Another unfinished trip currently occupies this truck or driver.");
        }
        if (desired == BookingStatus.DELIVERED) verifyCode(b, req.deliveryCode());
        if (desired == BookingStatus.LOADING && b.isBroadcast()) {
            verifyPickupCode(b, req.pickupCode());
            b.setPickupVerifiedAt(clock.instant());
        }
        transition(b, desired);
        return detail(b, caller);
    }

    @Transactional(readOnly = true)
    public DriverWorkspace workspace(AuthUser caller) {
        requireDriver(caller);
        return workspaceFor(caller);
    }

    @Transactional
    public DriverWorkspace availability(AuthUser caller, boolean online) {
        requireDriver(caller);
        users.lockById(caller.id()).orElseThrow(() -> ApiException.notFound("Driver not found.")).setOnline(online);
        return workspaceFor(caller);
    }

    @Transactional
    public DriverWorkspace location(AuthUser caller, GeoPoint point) {
        requireDriver(caller);
        point.validate();
        var driver = users.lockById(caller.id()).orElseThrow();
        if (!driver.isOnline()) throw ApiException.conflict("Go online before sharing your driver location.");
        Truck truck = trucks.findByDriverId(caller.id())
            .orElseThrow(() -> ApiException.conflict("No truck is assigned to this driver."));
        truck = trucks.lockById(truck.getId()).orElseThrow();
        truck.setCurrentLat(point.lat());
        truck.setCurrentLng(point.lng());
        truck.setLocationUpdatedAt(clock.instant());
        return workspaceFor(caller);
    }

    private boolean nearby(Truck truck, GeoPoint pickup) {
        return truck.getLocationUpdatedAt() != null
            && !truck.getLocationUpdatedAt().isBefore(clock.instant().minusSeconds(300))
            && CityDirectory.haversineKm(pickup.lat(), pickup.lng(), truck.getCurrentLat(), truck.getCurrentLng()) <= DISPATCH_RADIUS_KM;
    }

    private boolean eligible(Booking b, Truck truck) {
        return truck.getDriver() != null && truck.getDriver().getRole() == Role.DRIVER && truck.getDriver().isOnline()
            && truck.getStatus() == FleetStatus.AVAILABLE && truck.getVerification() == KycStatus.VERIFIED
            && truck.getCapacityTons().compareTo(b.getWeightTons()) >= 0
            && (b.getRequestedCategory() == null || b.getRequestedCategory().equals(truck.getCategory()))
            && !b.getDeclinedDriverIds().contains(truck.getDriver().getId())
            && b.getPickupDate().atTime(LocalTime.parse(b.getPickupWindowEnd())).atZone(BookingSchedule.ZONE).toInstant().isAfter(clock.instant())
            && nearby(truck, new GeoPoint(b.getPickupLat(), b.getPickupLng()))
            && schedule.available(truck.getId(), truck.getDriver().getId(), b.getId(),
                schedule.window(b.getPickupDate(), b.getPickupWindowStart(), b.getPickupWindowEnd(), b.getDistanceKm()));
    }

    private DriverWorkspace workspaceFor(AuthUser caller) {
        LocalDate recent = LocalDate.now(clock).minusDays(30);
        var driver = users.findById(caller.id()).orElseThrow();
        Truck vehicle = trucks.findByDriverId(caller.id()).orElse(null);
        var visible = new ArrayList<>(bookings.findByDriverIdOrderByPickupDateDescIdDesc(caller.id()).stream()
                .filter(b -> !b.isBroadcast() || b.getStatus() != BookingStatus.REQUESTED)
                .filter(b -> (b.getStatus() != BookingStatus.DELIVERED && b.getStatus() != BookingStatus.CANCELLED)
                    || !b.getPickupDate().isBefore(recent))
                .map(b -> detail(b, caller)).toList());
        if (driver.isOnline() && vehicle != null)
            bookings.findByStatusAndBroadcastTrueOrderByIdDesc(BookingStatus.REQUESTED).stream()
                .filter(b -> eligible(b, vehicle)).map(b -> detail(b, caller)).forEach(visible::add);
        return new DriverWorkspace(driver.isOnline(), visible,
            vehicle == null || vehicle.getLocationUpdatedAt() == null ? null : new GeoPoint(vehicle.getCurrentLat(), vehicle.getCurrentLng()),
            vehicle == null || vehicle.getLocationUpdatedAt() == null ? null : vehicle.getLocationUpdatedAt().toString());
    }

    private void verifyPickupCode(Booking b, String code) {
        Instant now = clock.instant();
        if (b.getPickupCodeLockedUntil() != null && b.getPickupCodeLockedUntil().isAfter(now))
            throw ApiException.conflict("Pickup verification is locked for 15 minutes after repeated failed attempts.");
        if (b.getPickupCodeLockedUntil() != null) {
            b.setPickupCodeFailures(0);
            b.setPickupCodeLockedUntil(null);
        }
        if (code == null || !code.matches("[0-9]{6}") || b.getPickupCode() == null
            || !MessageDigest.isEqual(code.getBytes(StandardCharsets.UTF_8), b.getPickupCode().getBytes(StandardCharsets.UTF_8))) {
            b.setPickupCodeFailures(b.getPickupCodeFailures() + 1);
            if (b.getPickupCodeFailures() >= 5) b.setPickupCodeLockedUntil(now.plusSeconds(900));
            throw new DeliveryCodeException("Pickup code is invalid. After 5 failed attempts verification locks for 15 minutes.");
        }
        b.setPickupCodeFailures(0);
        b.setPickupCodeLockedUntil(null);
    }

    private void verifyCode(Booking b, String code) {
        Instant now = clock.instant();
        if (b.getCodeLockedUntil() != null && b.getCodeLockedUntil().isAfter(now))
            throw ApiException.conflict("Delivery verification is locked for 15 minutes after repeated failed attempts.");
        if (b.getCodeLockedUntil() != null) {
            b.setCodeFailures(0);
            b.setCodeLockedUntil(null);
        }
        boolean matches = code != null && code.matches("[0-9]{6}") && b.getDeliveryCode() != null
            && MessageDigest.isEqual(code.getBytes(StandardCharsets.UTF_8), b.getDeliveryCode().getBytes(StandardCharsets.UTF_8));
        if (!matches) {
            b.setCodeFailures(b.getCodeFailures() + 1);
            if (b.getCodeFailures() >= 5) b.setCodeLockedUntil(now.plusSeconds(900));
            throw new DeliveryCodeException("Delivery code is invalid. After 5 failed attempts verification locks for 15 minutes.");
        }
        b.setCodeFailures(0);
        b.setCodeLockedUntil(null);
    }

    public static class DeliveryCodeException extends ApiException {
        DeliveryCodeException(String message) { super(org.springframework.http.HttpStatus.BAD_REQUEST, message); }
    }

    private Booking locked(String reference, AuthUser caller, boolean driver) {
        Booking initial = find(reference);
        if (driver) {
            requireDriver(caller);
            if (initial.getDriver() == null || !initial.getDriver().getId().equals(caller.id()))
                throw ApiException.forbidden("This is not your assigned booking.");
        } else if (caller.role() != Role.CUSTOMER || !initial.getCustomer().getId().equals(caller.id())) {
            throw ApiException.forbidden("This is not your booking.");
        }
        Booking result = lockResources(reference);
        if (driver && !result.getDriver().getId().equals(caller.id()))
            throw ApiException.forbidden("This is not your assigned booking.");
        return result;
    }

    private Booking lockResources(String reference) {
        Booking initial = find(reference);
        if (initial.getDriver() == null) {
            Booking result = bookings.lockByReference(reference).orElseThrow();
            entityManager.refresh(result);
            if (result.getDriver() != null)
                throw ApiException.conflict("A driver just accepted. Refresh the booking and retry this action.");
            return result;
        }
        // Every mutation uses driver -> truck -> booking, never a joined FOR UPDATE.
        users.lockById(initial.getDriver().getId()).orElseThrow();
        trucks.lockById(initial.getTruck().getId()).orElseThrow();
        Booking locked = bookings.lockByReference(reference).orElseThrow();
        // A prior read may already have populated the persistence context while waiting for a lock.
        entityManager.refresh(locked);
        entityManager.refresh(locked.getDriver());
        entityManager.refresh(locked.getTruck());
        return locked;
    }

    private void requireDriver(AuthUser caller) {
        if (caller.role() != Role.DRIVER) throw ApiException.forbidden("Only drivers can use the driver workspace.");
    }

    private void recheck(Booking b) {
        validateCargo(b.getGoodsCategory());
        validateTruck(b.getTruck(), b.getWeightTons());
        if (!b.getDriver().getId().equals(b.getTruck().getDriver().getId()))
            throw ApiException.conflict("The assigned driver has changed. Request another truck.");
        var window = schedule.validate(b.getPickupDate(), b.getPickupWindowStart(), b.getPickupWindowEnd(), b.getDistanceKm());
        if (!schedule.available(b.getTruck().getId(), b.getDriver().getId(), b.getId(), window))
            throw ApiException.conflict("The truck or driver has an overlapping reservation.");
    }

    private void validateTruck(Truck truck, BigDecimal weight) {
        if (truck.getStatus() != FleetStatus.AVAILABLE || truck.getVerification() != KycStatus.VERIFIED
            || truck.getDriver() == null || truck.getDriver().getRole() != Role.DRIVER || !truck.getDriver().isOnline())
            throw ApiException.conflict("Choose a verified, available truck with an online driver.");
        if (weight == null || weight.signum() <= 0 || truck.getCapacityTons().compareTo(weight) < 0)
            throw ApiException.badRequest("This truck cannot carry that payload.");
    }

    private void validateCargo(String category) {
        if (category == null || !CARGO.contains(category)) throw ApiException.badRequest("Select a supported goods category.");
    }

    private void transition(Booking b, BookingStatus status) {
        b.setStatus(status);
        b.getEvents().add(new BookingEvent(b, status, clock.instant()));
    }

    private String newCode() { return String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000)); }

    private String fingerprint(CreateBookingRequest req) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(mapper.writeValueAsBytes(req)));
        } catch (Exception e) {
            throw new IllegalStateException("Unable to fingerprint booking request.", e);
        }
    }

    private BookingDetail detail(Booking b, AuthUser caller) {
        return toDetail(b, payments.existsByBookingIdAndType(b.getId(), PaymentType.ADVANCE), caller);
    }

    @Transactional(readOnly = true)
    public List<BookingSummary> mine(AuthUser caller) {
        if (caller.role() != Role.CUSTOMER) throw ApiException.forbidden("Only customers can list their bookings.");
        return bookings.findByCustomerIdOrderByPickupDateDescIdDesc(caller.id()).stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public List<BookingSummary> adminSearch(String status, String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return bookings.findAllByOrderByPickupDateDescIdDesc().stream()
            .filter(b -> status == null || status.isBlank() || b.getStatus().label().equalsIgnoreCase(status))
            .filter(b -> q.isEmpty() || List.of(b.getReference(), b.getCustomer().getFullName(), b.getDriver() == null ? "" : b.getDriver().getFullName(),
                b.getPickupCity(), b.getDestinationCity()).stream().anyMatch(s -> s.toLowerCase(Locale.ROOT).contains(q)))
            .map(this::toSummary).toList();
    }

    private Booking find(String reference) {
        return bookings.findByReference(reference).orElseThrow(() -> ApiException.notFound("Booking not found."));
    }

    private BookingSummary toSummary(Booking b) {
        return new BookingSummary(b.getReference(), b.getCustomer().getFullName(), b.getPickupCity(), b.getDestinationCity(),
            (b.getTruck() == null ? b.getQuotedTruck() : b.getTruck()).getCategory(),
            b.getDriver() == null ? "No driver assigned" : b.getDriver().getFullName(),
            b.getTotalFare(), b.getStatus().label(), b.getPickupDate().toString());
    }

    private BookingDetail toDetail(Booking b, boolean advancePaid, AuthUser caller) {
        var c = b.getCustomer();
        var d = b.getDriver();
        var t = b.getTruck() == null ? b.getQuotedTruck() : b.getTruck();
        FareBreakdown fare = new FareBreakdown(b.getBaseFare(), b.getDistanceKm(), b.getRatePerKm(), b.getDistanceCharge(),
            b.getLoadingCharge(), b.getTollCharge(), b.getAdditionalCharge(), b.getTotalFare(), b.getAdvanceAmount(), b.getRemainingAmount());
        return new BookingDetail(b.getReference(), b.getStatus().label(), b.getPickupCity(), b.getDestinationCity(),
            b.getPickupDate().toString(), b.getGoodsCategory(), b.getWeightTons().doubleValue(), b.getGoodsValue(), b.getNotes(),
            new PartyDto(c.getFullName(), "+91 " + c.getMobile().substring(0, 2) + "XXX XXX" + c.getMobile().substring(8), c.getCompanyName()),
            d == null
                ? new PartyDto("Awaiting nearby driver", "Broadcast within 10 km; first eligible acceptance wins", null)
                : new PartyDto(d.getFullName(), (d.getRating() == null ? "–" : d.getRating() + " ★") + " · " + d.getCompletedTrips() + " trips", null),
            new PartyDto(t.getCategory(), TruckService.maskRegistration(t.getRegistration()), t.getCapacityTons() + " t"),
            fare, advancePaid, b.getPickupWindowStart(), b.getPickupWindowEnd(),
            (caller.role() == Role.ADMIN || (caller.role() == Role.CUSTOMER && b.getCustomer().getId().equals(caller.id())))
                ? b.getDeliveryCode() : null,
            b.getEvents().stream().map(e -> new TimelineEntry(e.getStatus().label(), e.getAt().toString())).toList(),
            b.getPickupLat() == null ? null : new GeoPoint(b.getPickupLat(), b.getPickupLng()),
            b.getDestinationLat() == null || (caller.role() == Role.DRIVER && b.getPickupVerifiedAt() == null)
                ? null : new GeoPoint(b.getDestinationLat(), b.getDestinationLng()),
            caller.role() == Role.DRIVER ? null : b.getPickupCode(), b.getPickupVerifiedAt() != null, b.isBroadcast(),
            caller.role() == Role.DRIVER && d != null && d.getId().equals(caller.id())
                && b.getStatus() != BookingStatus.REQUESTED && b.getStatus() != BookingStatus.CANCELLED
                && b.getStatus() != BookingStatus.DELIVERED ? "+91" + c.getMobile() : null);
    }
}
