package com.truckconnect.booking;

import com.truckconnect.booking.BookingDtos.*;
import com.truckconnect.common.ApiException;
import com.truckconnect.geo.CityDirectory;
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
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class BookingService {
    private final BookingRepository bookings;
    private final TruckRepository trucks;
    private final UserRepository users;
    private final PaymentRepository payments;
    private final FareService fares;

    @Transactional
    public BookingDetail create(AuthUser caller, CreateBookingRequest req) {
        if (caller.role() != Role.CUSTOMER) throw ApiException.forbidden("Only customers can book trucks.");
        if (!CityDirectory.exists(req.pickup()) || !CityDirectory.exists(req.destination()))
            throw ApiException.badRequest("We don’t serve that city yet.");
        if (req.pickup().equals(req.destination())) throw ApiException.badRequest("Pickup and delivery cities must differ.");

        Truck truck = trucks.findById(req.truckId()).orElseThrow(() -> ApiException.notFound("Truck not found."));
        if (truck.getStatus() != FleetStatus.AVAILABLE || truck.getDriver() == null)
            throw ApiException.conflict("This truck was just booked. Please choose another.");
        if (truck.getCapacityTons().compareTo(req.weightTons()) < 0)
            throw ApiException.badRequest("This truck can’t carry that much weight.");

        int km = CityDirectory.tripKm(req.pickup(), req.destination());
        FareBreakdown f = fares.calculate(truck.getRatePerKm(), truck.getCapacityTons(), km);

        Booking b = new Booking();
        b.setReference("TC-" + bookings.nextReferenceNumber());
        b.setCustomer(users.getReferenceById(caller.id()));
        b.setTruck(truck);
        b.setDriver(truck.getDriver());
        b.setPickupCity(req.pickup());
        b.setDestinationCity(req.destination());
        b.setPickupDate(req.pickupDate());
        b.setGoodsCategory(req.goodsCategory());
        b.setWeightTons(req.weightTons());
        b.setGoodsValue(req.goodsValue());
        b.setNotes(req.notes());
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
        b.setStatus(BookingStatus.REQUESTED);
        bookings.saveAndFlush(b);
        return load(b.getReference(), caller);
    }

    /** Simulated 20% advance. Confirms the booking and reserves the truck. */
    @Transactional
    public BookingDetail payAdvance(AuthUser caller, String reference) {
        Booking b = find(reference);
        if (!b.getCustomer().getId().equals(caller.id())) throw ApiException.forbidden("This isn’t your booking.");
        if (b.getStatus() != BookingStatus.REQUESTED || payments.existsByBookingIdAndType(b.getId(), PaymentType.ADVANCE))
            throw ApiException.conflict("The advance for this booking has already been recorded.");
        if (b.getTruck().getStatus() != FleetStatus.AVAILABLE)
            throw ApiException.conflict("This truck was just booked. Please choose another.");

        Payment p = new Payment();
        p.setBooking(b);
        p.setType(PaymentType.ADVANCE);
        p.setAmount(b.getAdvanceAmount());
        p.setStatus("SIMULATED");
        p.setProviderRef("SIM-ADV-" + reference.substring(3) + "-" + System.currentTimeMillis() % 100000);
        payments.save(p);

        b.setStatus(BookingStatus.CONFIRMED);
        b.getTruck().setStatus(FleetStatus.ON_TRIP);
        return toDetail(b, true);
    }

    @Transactional(readOnly = true)
    public BookingDetail load(String reference, AuthUser caller) {
        Booking b = find(reference);
        boolean allowed = caller.role() == Role.ADMIN
            || b.getCustomer().getId().equals(caller.id())
            || b.getDriver().getId().equals(caller.id());
        if (!allowed) throw ApiException.forbidden("You don’t have access to this booking.");
        return toDetail(b, payments.existsByBookingIdAndType(b.getId(), PaymentType.ADVANCE));
    }

    @Transactional(readOnly = true)
    public List<BookingSummary> mine(AuthUser caller) {
        return bookings.findByCustomerIdOrderByPickupDateDescIdDesc(caller.id()).stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public List<BookingSummary> adminSearch(String status, String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return bookings.findAllByOrderByPickupDateDescIdDesc().stream()
            .filter(b -> status == null || status.isBlank() || b.getStatus().label().equalsIgnoreCase(status))
            .filter(b -> q.isEmpty() || List.of(b.getReference(), b.getCustomer().getFullName(), b.getDriver().getFullName(),
                b.getPickupCity(), b.getDestinationCity()).stream().anyMatch(s -> s.toLowerCase(Locale.ROOT).contains(q)))
            .map(this::toSummary).toList();
    }

    private Booking find(String reference) {
        return bookings.findByReference(reference).orElseThrow(() -> ApiException.notFound("Booking not found."));
    }

    private BookingSummary toSummary(Booking b) {
        return new BookingSummary(b.getReference(), b.getCustomer().getFullName(), b.getPickupCity(), b.getDestinationCity(),
            b.getTruck().getCategory(), b.getDriver().getFullName(), b.getTotalFare(), b.getStatus().label(), b.getPickupDate().toString());
    }

    private BookingDetail toDetail(Booking b, boolean advancePaid) {
        var c = b.getCustomer();
        var d = b.getDriver();
        var t = b.getTruck();
        FareBreakdown fare = new FareBreakdown(b.getBaseFare(), b.getDistanceKm(), b.getRatePerKm(), b.getDistanceCharge(),
            b.getLoadingCharge(), b.getTollCharge(), b.getAdditionalCharge(), b.getTotalFare(), b.getAdvanceAmount(), b.getRemainingAmount());
        return new BookingDetail(b.getReference(), b.getStatus().label(), b.getPickupCity(), b.getDestinationCity(),
            b.getPickupDate().toString(), b.getGoodsCategory(), b.getWeightTons().doubleValue(), b.getGoodsValue(), b.getNotes(),
            new PartyDto(c.getFullName(), "+91 " + c.getMobile().substring(0, 2) + "XXX XXX" + c.getMobile().substring(8), c.getCompanyName()),
            new PartyDto(d.getFullName(), (d.getRating() == null ? "–" : d.getRating() + " ★") + " · " + d.getCompletedTrips() + " trips", null),
            new PartyDto(t.getCategory(), TruckService.maskRegistration(t.getRegistration()), t.getCapacityTons() + " t"),
            fare, advancePaid);
    }
}
