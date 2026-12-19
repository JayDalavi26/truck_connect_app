package com.truckconnect.booking;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.truckconnect.booking.BookingDtos.*;
import com.truckconnect.common.ApiException;
import com.truckconnect.geo.GeoPoint;
import com.truckconnect.kyc.KycStatus;
import com.truckconnect.payment.PaymentRepository;
import com.truckconnect.owner.OwnerService;
import com.truckconnect.security.AuthUser;
import com.truckconnect.security.JwtService;
import com.truckconnect.truck.*;
import com.truckconnect.user.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:lifecycle;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=10000",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.datasource.username=sa", "spring.datasource.password=",
    "spring.flyway.locations=classpath:db/h2"
})
@AutoConfigureMockMvc
@Import(BookingLifecycleTest.TestClock.class)
class BookingLifecycleTest {
    private static final LocalDate TODAY = LocalDate.now(BookingSchedule.ZONE);
    private static final AtomicInteger IDS = new AtomicInteger(100);

    @TestConfiguration
    static class TestClock {
        @Bean @Primary
        Clock testClock() {
            return Clock.fixed(TODAY.atTime(11, 0).atZone(BookingSchedule.ZONE).toInstant(), BookingSchedule.ZONE);
        }
    }

    @Autowired BookingService service;
    @Autowired BookingRepository bookings;
    @Autowired UserRepository users;
    @Autowired TruckRepository trucks;
    @Autowired TruckService discovery;
    @Autowired PaymentRepository payments;
    @Autowired JdbcTemplate jdbc;
    @Autowired MockMvc mvc;
    @Autowired JwtService jwt;
    @Autowired ObjectMapper mapper;
    @Autowired OwnerService owners;
    private User customer, otherCustomer, driver, otherDriver;
    private Truck truck;

    @Test
    void ownerCanCreatePersistentUnverifiedTruckAndAssignRegisteredDriver() throws Exception {
        User owner = user(Role.OWNER);
        String registration = "MH 31 TC " + String.format("%04d", IDS.incrementAndGet());
        String body = mapper.writeValueAsString(Map.of("registration", " " + registration.toLowerCase() + " ",
            "category", "Mini Truck", "capacityTons", new BigDecimal("1.5"), "ratePerKm", 20,
            "ownerId", truck.getOwner().getId(), "verification", "VERIFIED"));
        String response = mvc.perform(post("/api/v1/owner/trucks")
            .header("Authorization", bearer(owner)).contentType("application/json").content(body))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.registration").value(registration))
            .andExpect(jsonPath("$.verification").value("Not Submitted")).andExpect(jsonPath("$.driver").isEmpty())
            .andReturn().getResponse().getContentAsString();
        Long id = Long.valueOf(mapper.readTree(response).get("id").asText());
        Truck stored = trucks.findById(id).orElseThrow();
        assertThat(stored.getOwner().getId()).isEqualTo(owner.getId());
        assertThat(stored.getRatePerKm()).isEqualTo(20);
        assertThat(stored.getCapacityTons()).isEqualByComparingTo("1.5");
        assertThat(stored.getLocationUpdatedAt()).isNull();
        assertThat(owners.fleet(auth(owner))).singleElement().satisfies(t -> assertThat(t.id()).isEqualTo(id.toString()));
        assertThat(owners.fleet(auth(truck.getOwner()))).noneMatch(t -> t.id().equals(id.toString()));
        mvc.perform(post("/api/v1/owner/trucks")
            .header("Authorization", bearer(owner)).contentType("application/json").content(body))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("A truck with this registration already exists."));
        assertThat(owners.assign(auth(owner), id, otherDriver.getId()).driverId()).isEqualTo(otherDriver.getId());
        assertThat(trucks.findById(id).orElseThrow().getDriver().getId()).isEqualTo(otherDriver.getId());
    }

    @Test
    void truckCreationRejectsNonOwnersAndInvalidInput() throws Exception {
        User owner = truck.getOwner();
        String registration = "MH 31 TC " + String.format("%04d", IDS.incrementAndGet());
        Map<String, Object> valid = Map.of("registration", registration, "category", "Mini Truck",
            "capacityTons", new BigDecimal("1.5"), "ratePerKm", 20);
        mvc.perform(post("/api/v1/owner/trucks").header("Authorization", bearer(customer))
            .contentType("application/json").content(mapper.writeValueAsString(valid))).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/owner/trucks").contentType("application/json")
            .content(mapper.writeValueAsString(valid))).andExpect(status().isUnauthorized());
        for (Map<String, Object> invalid : List.<Map<String, Object>>of(
            Map.of("registration", "invalid"), Map.of("category", "Unknown Truck"),
            Map.of("capacityTons", 0), Map.of("capacityTons", new BigDecimal("40.01")),
            Map.of("capacityTons", new BigDecimal("1.001")), Map.of("ratePerKm", 0))) {
            Map<String, Object> body = new java.util.LinkedHashMap<>(valid);
            body.putAll(invalid);
            mvc.perform(post("/api/v1/owner/trucks").header("Authorization", bearer(owner))
                .contentType("application/json").content(mapper.writeValueAsString(body)))
                .andExpect(status().isBadRequest());
        }
        assertThat(trucks.existsByRegistration(registration)).isFalse();
    }

    @Test
    void ownerDirectoryIncludesRegisteredDriversAndCurrentTruckCategories() throws Exception {
        otherDriver.setDriverTruckCategory("Mini Truck");
        otherDriver.setCity("Pune");
        users.saveAndFlush(otherDriver);
        User owner = truck.getOwner();
        var directory = owners.drivers(auth(owner));
        assertThat(directory).filteredOn(d -> d.id().equals(otherDriver.getId()))
            .singleElement().satisfies(d -> {
                assertThat(d.truckCategory()).isEqualTo("Mini Truck");
                assertThat(d.city()).isEqualTo("Pune");
                assertThat(d.assigned()).isFalse();
            });
        assertThat(directory).filteredOn(d -> d.id().equals(driver.getId()))
            .singleElement().satisfies(d -> {
                assertThat(d.assignedTruckCategory()).isEqualTo("Heavy Truck");
                assertThat(d.assigned()).isTrue();
            });
        assertThat(directory).noneMatch(d -> d.id().equals(customer.getId()));
        mvc.perform(get("/api/v1/owner/drivers").header("Authorization", bearer(owner)))
            .andExpect(status().isOk());
        mvc.perform(get("/api/v1/owner/drivers").header("Authorization", bearer(customer)))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/owner/drivers")).andExpect(status().isUnauthorized());
    }

    @Test
    void ownerAssignmentsPersistRespectOwnershipAndResetOldLocation() throws Exception {
        User owner = truck.getOwner();
        User otherOwner = user(Role.OWNER);
        assertThat(owners.fleet(auth(owner))).anyMatch(t -> t.id().equals(truck.getId().toString()));
        assertThat(owners.fleet(auth(otherOwner))).isEmpty();
        mvc.perform(put("/api/v1/owner/trucks/" + truck.getId() + "/driver")
            .header("Authorization", bearer(otherOwner)).contentType("application/json")
            .content("{\"driverId\":null}")).andExpect(status().isForbidden());
        owners.assign(auth(owner), truck.getId(), null);
        truck = trucks.findById(truck.getId()).orElseThrow();
        truck.setLocationUpdatedAt(Instant.now());
        trucks.saveAndFlush(truck);
        mvc.perform(put("/api/v1/owner/trucks/" + truck.getId() + "/driver")
            .header("Authorization", bearer(owner)).contentType("application/json")
            .content("{\"driverId\":" + otherDriver.getId() + "}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.driverId").value(otherDriver.getId()));
        assertThat(trucks.findById(truck.getId()).orElseThrow().getDriver().getId()).isEqualTo(otherDriver.getId());
        assertThat(trucks.findById(truck.getId()).orElseThrow().getLocationUpdatedAt()).isNull();
        owners.assign(auth(owner), truck.getId(), null);
        assertThat(trucks.findById(truck.getId()).orElseThrow().getDriver()).isNull();
        assertThatThrownBy(() -> owners.assign(auth(owner), truck.getId(), customer.getId()))
            .isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus().value()).isEqualTo(400));
    }

    @Test
    void assignmentsCannotStealDriversOrChangeReservedTrucks() {
        User owner = truck.getOwner();
        Truck other = secondTruck(otherDriver, owner);
        conflict(() -> owners.assign(auth(owner), other.getId(), driver.getId()));
        owners.assign(auth(owner), other.getId(), null);
        conflict(() -> owners.assign(auth(owner), other.getId(), driver.getId()));
        String reference = create(customer, null, TODAY).reference();
        service.accept(auth(driver), reference);
        conflict(() -> owners.assign(auth(owner), truck.getId(), null));
        assertThat(trucks.findById(truck.getId()).orElseThrow().getDriver().getId()).isEqualTo(driver.getId());
    }

    @Test
    void simultaneousOwnerAssignmentsCannotAllocateOneDriverToTwoTrucks() throws Exception {
        User owner = truck.getOwner();
        owners.assign(auth(owner), truck.getId(), null);
        Truck other = secondTruck(null, owner);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Future<String> first = pool.submit(() -> concurrentResult(start, () -> {
                owners.assign(auth(owner), truck.getId(), otherDriver.getId());
                return "ASSIGNED";
            }));
            Future<String> second = pool.submit(() -> concurrentResult(start, () -> {
                owners.assign(auth(owner), other.getId(), otherDriver.getId());
                return "ASSIGNED";
            }));
            start.countDown();
            assertThat(List.of(first.get(15, TimeUnit.SECONDS), second.get(15, TimeUnit.SECONDS)))
                .containsExactlyInAnyOrder("ASSIGNED", "CONFLICT");
            assertThat(jdbc.queryForObject("select count(*) from trucks where driver_id=?", Integer.class,
                otherDriver.getId())).isEqualTo(1);
        } finally {
            pool.shutdownNow();
        }
    }

    private Truck secondTruck(User assignedDriver, User owner) {
        Truck other = new Truck();
        other.setRegistration("TEST-" + IDS.incrementAndGet());
        other.setCategory("Mini Truck");
        other.setCapacityTons(new BigDecimal("1.5"));
        other.setRatePerKm(20);
        other.setOwner(owner);
        other.setDriver(assignedDriver);
        other.setVerification(KycStatus.VERIFIED);
        other.setStatus(FleetStatus.AVAILABLE);
        return trucks.saveAndFlush(other);
    }

    @Test
    void consoleIsNotPublicOutsideLocalProfile() throws Exception {
        mvc.perform(get("/h2-console/login.jsp"))
            .andExpect(status().isUnauthorized())
            .andExpect(header().string("X-Frame-Options", "DENY"));
    }

    @BeforeEach
    void fixtures() {
        customer = user(Role.CUSTOMER);
        otherCustomer = user(Role.CUSTOMER);
        driver = user(Role.DRIVER);
        otherDriver = user(Role.DRIVER);
        truck = new Truck();
        truck.setRegistration("TEST-" + IDS.incrementAndGet());
        truck.setCategory("Heavy Truck");
        truck.setCapacityTons(new BigDecimal("16"));
        truck.setRatePerKm(52);
        truck.setOwner(users.findById(6L).orElseThrow());
        truck.setDriver(driver);
        truck.setVerification(KycStatus.VERIFIED);
        truck.setStatus(FleetStatus.AVAILABLE);
        truck.setCurrentLat(21.15);
        truck.setCurrentLng(79.09);
        truck = trucks.saveAndFlush(truck);
    }

    @Test
    void completeLifecyclePersistsEventsAndRedactsCodeAcrossAllDriverResponses() throws Exception {
        BookingDetail requested = create(customer, null, TODAY);
        assertThat(requested.status()).isEqualTo("Requested");
        assertThat(requested.deliveryCode()).isNull();
        assertThat(requested.advancePaid()).isFalse();
        conflict(() -> service.payAdvance(auth(customer), requested.reference()));
        assertThat(service.accept(auth(driver), requested.reference()).status()).isEqualTo("Accepted");
        BookingDetail confirmed = service.payAdvance(auth(customer), requested.reference());
        assertThat(confirmed.deliveryCode()).matches("\\d{6}");
        assertThat(confirmed.advancePaid()).isTrue();
        assertThat(service.load(requested.reference(), auth(driver)).deliveryCode()).isNull();
        assertThat(service.workspace(auth(driver)).bookings())
            .allMatch(b -> b.deliveryCode() == null);
        conflict(() -> service.cancel(auth(customer), requested.reference()));
        conflict(() -> service.progress(auth(driver), requested.reference(), new ProgressRequest("In Transit", null)));
        for (String status : List.of("At Pickup", "Loading", "In Transit", "At Dropoff")) {
            BookingDetail progressed = service.progress(auth(driver), requested.reference(), new ProgressRequest(status, null));
            assertThat(progressed.status()).isEqualTo(status);
            assertThat(progressed.deliveryCode()).isNull();
            service.progress(auth(driver), requested.reference(), new ProgressRequest(status, null));
        }
        String wrong = confirmed.deliveryCode().equals("000000") ? "000001" : "000000";
        assertThatThrownBy(() -> service.progress(auth(driver), requested.reference(), new ProgressRequest("Delivered", wrong)))
            .isInstanceOf(BookingService.DeliveryCodeException.class);
        assertThat(jdbc.queryForObject("select code_failures from bookings where reference=?", Integer.class,
            requested.reference())).isEqualTo(1);
        assertThat(service.load(requested.reference(), auth(customer)).status()).isEqualTo("At Dropoff");
        assertThat(service.progress(auth(driver), requested.reference(),
            new ProgressRequest("Delivered", confirmed.deliveryCode())).status()).isEqualTo("Delivered");
        BookingDetail delivered = service.load(requested.reference(), auth(customer));
        assertThat(delivered.timeline()).extracting(TimelineEntry::status)
            .containsExactly("Requested", "Accepted", "Confirmed", "At Pickup", "Loading", "In Transit", "At Dropoff", "Delivered");
        assertThat(delivered.timeline()).allMatch(e -> e.at().equals(TODAY.atTime(11, 0).atZone(BookingSchedule.ZONE).toInstant().toString()));
        assertThat(trucks.findById(truck.getId()).orElseThrow().getStatus()).isEqualTo(FleetStatus.AVAILABLE);
        // Delivery releases the dated reservation.
        String next = create(otherCustomer, null, TODAY).reference();
        assertThat(service.accept(auth(driver), next).status()).isEqualTo("Accepted");
        mvc.perform(get("/api/v1/bookings/" + requested.reference()).header("Authorization", bearer(driver)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.deliveryCode").isEmpty())
            .andExpect(jsonPath("$.timeline.length()").value(8));
    }

    @Test
    void rolesAndOwnershipProtectBothCustomerAndDriverCommands() throws Exception {
        String ref = create(customer, null, TODAY).reference();
        forbidden(() -> service.load(ref, auth(otherCustomer)));
        forbidden(() -> service.load(ref, auth(otherDriver)));
        forbidden(() -> service.accept(auth(otherDriver), ref));
        forbidden(() -> service.reject(auth(otherDriver), ref));
        forbidden(() -> service.progress(auth(otherDriver), ref, new ProgressRequest("At Pickup", null)));
        forbidden(() -> service.payAdvance(auth(otherCustomer), ref));
        forbidden(() -> service.cancel(auth(otherCustomer), ref));
        forbidden(() -> service.workspace(auth(customer)));
        assertThat(service.workspace(auth(otherDriver)).bookings()).isEmpty();
        assertThat(service.mine(auth(otherCustomer))).isEmpty();
        mvc.perform(get("/api/v1/driver/workspace").header("Authorization", bearer(customer)))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/bookings/" + ref).header("Authorization", bearer(otherDriver)))
            .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/bookings/" + ref)).andExpect(status().isUnauthorized());
        mvc.perform(options("/api/v1/bookings").header("Origin", "http://localhost:3000")
                .header("Access-Control-Request-Method", "POST")
                .header("Access-Control-Request-Headers", "Authorization,Content-Type,Idempotency-Key"))
            .andExpect(status().isOk())
            .andExpect(header().string("Access-Control-Allow-Headers", org.hamcrest.Matchers.containsString("Idempotency-Key")));
        mvc.perform(post("/api/v1/driver/bookings/" + ref + "/accept").header("Authorization", bearer(driver)))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("Accepted"));
        mvc.perform(put("/api/v1/driver/availability").header("Authorization", bearer(driver))
                .contentType("application/json").content("{\"online\":false}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.online").value(false))
            .andExpect(jsonPath("$.bookings[0].reference").value(ref));
    }

    @Test
    void idempotencyRetriesRecoverRequestAndRejectChangedPayload() throws Exception {
        String key = UUID.randomUUID().toString();
        BookingDetail first = create(customer, key, TODAY);
        assertThat(create(customer, key, TODAY).reference()).isEqualTo(first.reference());
        conflict(() -> create(customer, key, TODAY.plusDays(1)));
        assertThat(create(otherCustomer, key, TODAY).reference()).isNotEqualTo(first.reference());
        mvc.perform(post("/api/v1/bookings").header("Authorization", bearer(customer))
                .header("Idempotency-Key", key).contentType("application/json")
                .content(mapper.writeValueAsBytes(request(TODAY))))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.reference").value(first.reference()));
    }

    @Test
    void concurrentRequestsStayUnreservedAndOnlyOneOverlappingAcceptanceWins() throws Exception {
        String a = create(customer, null, TODAY).reference();
        String b = create(otherCustomer, null, TODAY).reference();
        List<String> results = race(() -> service.accept(auth(driver), a).status(),
            () -> service.accept(auth(driver), b).status());
        assertThat(results).containsExactlyInAnyOrder("Accepted", "CONFLICT");
        String accepted = service.load(a, auth(customer)).status().equals("Accepted") ? a : b;
        User acceptedCustomer = accepted.equals(a) ? customer : otherCustomer;
        List<String> advances = race(() -> service.payAdvance(auth(acceptedCustomer), accepted).status(),
            () -> service.payAdvance(auth(acceptedCustomer), accepted).status());
        assertThat(advances).containsExactly("Confirmed", "Confirmed");
        assertThat(jdbc.queryForObject("select count(*) from payments p join bookings b on b.id=p.booking_id "
            + "where b.reference=? and p.type='ADVANCE'", Integer.class, accepted)).isEqualTo(1);
        assertThat(service.load(accepted, auth(acceptedCustomer)).timeline()).hasSize(3);
        assertThatThrownBy(() -> jdbc.update("insert into payments(booking_id,type,amount,status,provider_ref) "
            + "select id,'ADVANCE',1,'SIMULATED','duplicate' from bookings where reference=?", accepted))
            .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
    }

    @Test
    void schedulingBoundsConflictsAndUnpaidCancellationReleaseReservation() {
        String a = create(customer, null, TODAY).reference();
        String pending = create(otherCustomer, null, TODAY).reference();
        service.accept(auth(driver), a);
        conflict(() -> service.accept(auth(driver), pending));
        assertThat(discovery.search("Nagpur", BigDecimal.ONE, "Any", TODAY, "10:00", "12:00", "Pune"))
            .noneMatch(t -> t.id().equals(truck.getId().toString()));
        String tomorrow = create(customer, null, TODAY.plusDays(2)).reference();
        assertThat(service.accept(auth(driver), tomorrow).status()).isEqualTo("Accepted");
        BookingDetail futureConfirmed = service.payAdvance(auth(customer), tomorrow);
        conflict(() -> service.progress(auth(driver), tomorrow, new ProgressRequest("At Pickup", null)));
        assertThat(futureConfirmed.status()).isEqualTo("Confirmed");
        assertThat(service.cancel(auth(customer), a).status()).isEqualTo("Cancelled");
        assertThat(service.accept(auth(driver), pending).status()).isEqualTo("Accepted");
        assertThatThrownBy(() -> create(customer, null, TODAY.plusDays(31))).isInstanceOf(ApiException.class);
        CreateBookingRequest malformed = new CreateBookingRequest(truck.getId(), "Nagpur", "Pune", TODAY,
            "Electronics", BigDecimal.ONE, 1000L, null, "25:00", "26:00");
        assertThatThrownBy(() -> service.create(auth(customer), malformed, null)).isInstanceOf(ApiException.class);
        String rejected = create(customer, null, TODAY.plusDays(5)).reference();
        assertThat(service.reject(auth(driver), rejected).status()).isEqualTo("Cancelled");
        assertThat(service.reject(auth(driver), rejected).timeline()).hasSize(2);
    }

    @Test
    void acceptanceAndDiscoveryRecheckDriverOnlineVerificationAndPayload() {
        String ref = create(customer, null, TODAY).reference();
        service.availability(auth(driver), false);
        conflict(() -> service.accept(auth(driver), ref));
        assertThat(discovery.search("Nagpur", BigDecimal.ONE, "Any", null, null, null, null))
            .noneMatch(t -> t.id().equals(truck.getId().toString()));
        service.availability(auth(driver), true);
        truck.setVerification(KycStatus.PENDING);
        trucks.saveAndFlush(truck);
        conflict(() -> service.accept(auth(driver), ref));
        assertThat(discovery.search("Nagpur", BigDecimal.ONE, "Any", null, null, null, null))
            .noneMatch(t -> t.id().equals(truck.getId().toString()));
        truck.setVerification(KycStatus.VERIFIED);
        truck.setCapacityTons(new BigDecimal("0.5"));
        trucks.saveAndFlush(truck);
        assertThatThrownBy(() -> service.accept(auth(driver), ref)).isInstanceOf(ApiException.class);
    }

    @Test
    void advanceRechecksAvailabilityAndImportCodeRemainsCustomerOnly() {
        String ref = create(customer, null, TODAY).reference();
        service.accept(auth(driver), ref);
        service.availability(auth(driver), false);
        conflict(() -> service.payAdvance(auth(customer), ref));
        assertThat(service.load(ref, auth(customer)).advancePaid()).isFalse();
        service.availability(auth(driver), true);
        service.payAdvance(auth(customer), ref);
        jdbc.update("update bookings set delivery_code=null where reference=?", ref);
        assertThat(service.load(ref, auth(driver)).deliveryCode()).isNull();
        String code = service.load(ref, auth(customer)).deliveryCode();
        assertThat(code).matches("\\d{6}");
        assertThat(service.load(ref, auth(customer)).deliveryCode()).isEqualTo(code);
        assertThat(service.workspace(auth(driver)).bookings()).allMatch(b -> b.deliveryCode() == null);
    }

    @Test
    void demoDriverCanReceiveARequestAfterHistoricalSeedMigration() {
        User demoCustomer = users.findById(2L).orElseThrow();
        User demoDriver = users.findById(8L).orElseThrow();
        CreateBookingRequest req = new CreateBookingRequest(1L, "Nagpur", "Pune", TODAY,
            "Industrial Machinery", new BigDecimal("8.5"), 1800000L, null, "10:00", "12:00");
        String ref = service.create(auth(demoCustomer), req, null).reference();
        assertThat(service.accept(auth(demoDriver), ref).status()).isEqualTo("Accepted");
        service.cancel(auth(demoCustomer), ref);
    }

    @Test
    void invalidCodeLengthAndRepeatedWrongCodesPersistLockout() {
        String ref = create(customer, null, TODAY).reference();
        service.accept(auth(driver), ref);
        String code = service.payAdvance(auth(customer), ref).deliveryCode();
        for (String status : List.of("At Pickup", "Loading", "In Transit", "At Dropoff"))
            service.progress(auth(driver), ref, new ProgressRequest(status, null));
        for (int i = 0; i < 5; i++)
            assertThatThrownBy(() -> service.progress(auth(driver), ref, new ProgressRequest("Delivered", "12345")))
                .isInstanceOf(BookingService.DeliveryCodeException.class);
        conflict(() -> service.progress(auth(driver), ref, new ProgressRequest("Delivered", code)));
        assertThat(service.load(ref, auth(customer)).status()).isEqualTo("At Dropoff");
        assertThat(jdbc.queryForObject("select code_failures from bookings where reference=?", Integer.class, ref)).isEqualTo(5);
        jdbc.update("update bookings set code_locked_until=? where reference=?",
            OffsetDateTime.of(TODAY, LocalTime.of(10, 59), ZoneOffset.ofHoursMinutes(5, 30)), ref);
        assertThat(service.progress(auth(driver), ref, new ProgressRequest("Delivered", code)).status()).isEqualTo("Delivered");
    }

    @Test
    void nearbyBroadcastHasExactlyOneWinnerAcrossConcurrentDriverHttpAcceptances() throws Exception {
        secondTruck();
        sharePositions();
        String ref = broadcast();
        assertThat(jdbc.queryForObject("select driver_id from bookings where reference=?", Long.class, ref)).isNull();
        assertThat(jdbc.queryForObject("select truck_id from bookings where reference=?", Long.class, ref)).isNull();
        assertThat(service.workspace(auth(driver)).bookings()).anyMatch(b -> b.reference().equals(ref));
        assertThat(service.workspace(auth(otherDriver)).bookings()).anyMatch(b -> b.reference().equals(ref));
        List<String> responses = race(
            () -> Integer.toString(mvc.perform(post("/api/v1/driver/bookings/" + ref + "/accept")
                .header("Authorization", bearer(driver))).andReturn().getResponse().getStatus()),
            () -> Integer.toString(mvc.perform(post("/api/v1/driver/bookings/" + ref + "/accept")
                .header("Authorization", bearer(otherDriver))).andReturn().getResponse().getStatus()));
        assertThat(responses).containsExactlyInAnyOrder("200", "409");
        long winnerId = jdbc.queryForObject("select driver_id from bookings where reference=?", Long.class, ref);
        User winner = winnerId == driver.getId() ? driver : otherDriver;
        User loser = winnerId == driver.getId() ? otherDriver : driver;
        assertThat(service.workspace(auth(loser)).bookings()).noneMatch(b -> b.reference().equals(ref));
        forbidden(() -> service.load(ref, auth(loser)));
        forbidden(() -> service.progress(auth(loser), ref, new ProgressRequest("At Pickup", null)));
        assertThat(service.load(ref, auth(customer)).driver().name()).isEqualTo(winner.getFullName());
        assertThat(service.load(ref, auth(customer)).timeline()).extracting(TimelineEntry::status).containsExactly("Requested", "Accepted");
    }

    @Test
    void broadcastDeclineIsDriverSpecificAndCustomerCancellationRemovesTheOffer() {
        secondTruck();
        sharePositions();
        String ref = broadcast();
        assertThat(service.reject(auth(driver), ref).status()).isEqualTo("Requested");
        assertThat(service.reject(auth(driver), ref).timeline()).hasSize(1);
        assertThat(service.workspace(auth(driver)).bookings()).noneMatch(b -> b.reference().equals(ref));
        assertThat(service.workspace(auth(otherDriver)).bookings()).anyMatch(b -> b.reference().equals(ref));
        assertThat(service.load(ref, auth(customer)).status()).isEqualTo("Requested");
        service.cancel(auth(customer), ref);
        conflict(() -> service.accept(auth(otherDriver), ref));
        assertThat(service.workspace(auth(otherDriver)).bookings()).noneMatch(b -> b.reference().equals(ref));
    }

    @Test
    void broadcastRechecksRadiusFreshnessPayloadCategoryAndOnlineStatus() throws Exception {
        Truck second = secondTruck();
        sharePositions();
        String ref = broadcast();
        assertThat(discovery.search("Nagpur", BigDecimal.ONE, "Any", TODAY, "10:00", "12:00", "Nagpur",
            new GeoPoint(21.15, 79.09), new GeoPoint(21.18, 79.12))).extracting(TruckService.TruckDto::id)
            .contains(truck.getId().toString(), second.getId().toString());
        service.location(auth(otherDriver), new GeoPoint(22.0, 80.0));
        assertThat(service.workspace(auth(otherDriver)).bookings()).noneMatch(b -> b.reference().equals(ref));
        conflict(() -> service.accept(auth(otherDriver), ref));
        service.location(auth(otherDriver), new GeoPoint(21.15, 79.09));
        jdbc.update("update trucks set capacity_tons=0.5 where id=?", second.getId());
        conflict(() -> service.accept(auth(otherDriver), ref));
        jdbc.update("update trucks set capacity_tons=16, category='Mini Truck' where id=?", second.getId());
        conflict(() -> service.accept(auth(otherDriver), ref));
        jdbc.update("update trucks set category='Heavy Truck', location_updated_at=? where id=?",
            TODAY.atTime(10, 54).atZone(BookingSchedule.ZONE).toOffsetDateTime(), second.getId());
        assertThat(service.workspace(auth(otherDriver)).bookings()).noneMatch(b -> b.reference().equals(ref));
        conflict(() -> service.accept(auth(otherDriver), ref));
        service.location(auth(otherDriver), new GeoPoint(21.15, 79.09));
        service.availability(auth(otherDriver), false);
        conflict(() -> service.accept(auth(otherDriver), ref));
        service.availability(auth(otherDriver), true);
        mvc.perform(put("/api/v1/driver/location").header("Authorization", bearer(otherDriver))
                .contentType("application/json").content("{\"lat\":91,\"lng\":0}"))
            .andExpect(status().isBadRequest());
        BookingDetail accepted = service.accept(auth(otherDriver), ref);
        assertThat(accepted.status()).isEqualTo("Accepted");
        assertThat(accepted.driver().name()).isEqualTo(otherDriver.getFullName());
        assertThat(accepted.fare().ratePerKm()).isEqualTo(52);
    }

    @Test
    void customerPhoneIsAvailableOnlyToAssignedDriverDuringAnActiveTrip() throws Exception {
        service.location(auth(driver), new GeoPoint(21.15, 79.09));
        String ref = broadcast();
        assertThat(service.workspace(auth(driver)).bookings()).filteredOn(b -> b.reference().equals(ref))
            .singleElement().satisfies(b -> assertThat(b.customerPhone()).isNull());
        assertThat(service.load(ref, auth(customer)).customerPhone()).isNull();
        assertThat(service.accept(auth(driver), ref).customerPhone()).isEqualTo("+91" + customer.getMobile());
        assertThat(service.workspace(auth(driver)).bookings()).filteredOn(b -> b.reference().equals(ref))
            .singleElement().satisfies(b -> assertThat(b.customerPhone()).isEqualTo("+91" + customer.getMobile()));
        mvc.perform(get("/api/v1/bookings/" + ref).header("Authorization", bearer(otherDriver)))
            .andExpect(status().isForbidden());
        service.cancel(auth(customer), ref);
        assertThat(service.load(ref, auth(driver)).customerPhone()).isNull();
    }

    @Test
    void pickupCodeGatesDestinationAndHasAnIndependentPersistedLockout() {
        service.location(auth(driver), new GeoPoint(21.15, 79.09));
        String ref = broadcast();
        service.accept(auth(driver), ref);
        BookingDetail confirmed = service.payAdvance(auth(customer), ref);
        assertThat(confirmed.pickupCode()).matches("\\d{6}").isNotEqualTo(confirmed.deliveryCode());
        assertThat(confirmed.fare().distanceKm()).isBetween(1, 10);
        BookingDetail driverView = service.load(ref, auth(driver));
        assertThat(driverView.pickupCode()).isNull();
        assertThat(driverView.deliveryCode()).isNull();
        assertThat(driverView.destinationLocation()).isNull();
        assertThat(driverView.pickupLocation()).isNotNull();
        service.progress(auth(driver), ref, new ProgressRequest("At Pickup", null));
        for (int i = 0; i < 5; i++)
            assertThatThrownBy(() -> service.progress(auth(driver), ref, new ProgressRequest("Loading", null, confirmed.deliveryCode())))
                .isInstanceOf(BookingService.DeliveryCodeException.class);
        conflict(() -> service.progress(auth(driver), ref, new ProgressRequest("Loading", null, confirmed.pickupCode())));
        assertThat(service.load(ref, auth(driver)).destinationLocation()).isNull();
        assertThat(jdbc.queryForObject("select pickup_code_failures from bookings where reference=?", Integer.class, ref)).isEqualTo(5);
        assertThat(jdbc.queryForObject("select code_failures from bookings where reference=?", Integer.class, ref)).isZero();
        jdbc.update("update bookings set pickup_code_locked_until=? where reference=?",
            TODAY.atTime(10, 59).atZone(BookingSchedule.ZONE).toOffsetDateTime(), ref);
        BookingDetail loading = service.progress(auth(driver), ref, new ProgressRequest("Loading", null, confirmed.pickupCode()));
        assertThat(loading.pickupVerified()).isTrue();
        assertThat(loading.destinationLocation()).isEqualTo(confirmed.destinationLocation());
        assertThat(loading.pickupCode()).isNull();
        assertThat(loading.deliveryCode()).isNull();
        service.progress(auth(driver), ref, new ProgressRequest("In Transit", null));
        service.progress(auth(driver), ref, new ProgressRequest("At Dropoff", null));
        assertThatThrownBy(() -> service.progress(auth(driver), ref, new ProgressRequest("Delivered", confirmed.pickupCode())))
            .isInstanceOf(BookingService.DeliveryCodeException.class);
        assertThat(service.progress(auth(driver), ref, new ProgressRequest("Delivered", confirmed.deliveryCode())).status()).isEqualTo("Delivered");
        assertThat(service.load(ref, auth(driver)).customerPhone()).isNull();
    }

    private Truck secondTruck() {
        Truck second = new Truck();
        second.setRegistration("TEST-" + IDS.incrementAndGet());
        second.setCategory("Heavy Truck"); second.setCapacityTons(new BigDecimal("16")); second.setRatePerKm(60);
        second.setOwner(truck.getOwner()); second.setDriver(otherDriver);
        second.setStatus(FleetStatus.AVAILABLE); second.setVerification(KycStatus.VERIFIED);
        second.setCurrentLat(21.15); second.setCurrentLng(79.09);
        return trucks.saveAndFlush(second);
    }

    private void sharePositions() {
        service.location(auth(driver), new GeoPoint(21.15, 79.09));
        service.location(auth(otherDriver), new GeoPoint(21.15, 79.09));
    }

    private String broadcast() {
        return service.create(auth(customer), new CreateBookingRequest(truck.getId(), "Nagpur", "Nagpur", TODAY,
            "Electronics", BigDecimal.ONE, 1000L, null, "10:00", "12:00",
            new GeoPoint(21.15, 79.09), new GeoPoint(21.18, 79.12), "Heavy Truck"), null).reference();
    }

    private List<String> race(Callable<String> a, Callable<String> b) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Callable<String> left = () -> concurrentResult(start, a);
            Callable<String> right = () -> concurrentResult(start, b);
            Future<String> first = executor.submit(left);
            Future<String> second = executor.submit(right);
            start.countDown();
            return List.of(first.get(15, TimeUnit.SECONDS), second.get(15, TimeUnit.SECONDS));
        } finally {
            executor.shutdownNow();
        }
    }

    private String concurrentResult(CountDownLatch start, Callable<String> action) throws Exception {
        start.await();
        try {
            return action.call();
        } catch (ApiException e) {
            if (e.getStatus().value() != 409) throw e;
            return "CONFLICT";
        }
    }

    private BookingDetail create(User user, String key, LocalDate date) {
        return service.create(auth(user), request(date), key);
    }

    private CreateBookingRequest request(LocalDate date) {
        return new CreateBookingRequest(truck.getId(), "Nagpur", "Pune", date,
            "Electronics", BigDecimal.ONE, 1000L, null, "10:00", "12:00");
    }

    private User user(Role role) {
        int id = IDS.incrementAndGet();
        User user = new User();
        user.setFullName("Test " + id);
        user.setEmail("test" + id + "@example.test");
        user.setMobile("8" + String.format("%09d", id));
        user.setPasswordHash("{noop}Test@123");
        user.setRole(role);
        user.setOnline(true);
        return users.saveAndFlush(user);
    }

    private AuthUser auth(User user) { return new AuthUser(user.getId(), user.getEmail(), user.getRole()); }
    private String bearer(User user) { return "Bearer " + jwt.issue(user); }
    private void conflict(Runnable command) {
        assertThatThrownBy(command::run).isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus().value()).isEqualTo(409));
    }
    private void forbidden(Runnable command) {
        assertThatThrownBy(command::run).isInstanceOfSatisfying(ApiException.class, e -> assertThat(e.getStatus().value()).isEqualTo(403));
    }
}
