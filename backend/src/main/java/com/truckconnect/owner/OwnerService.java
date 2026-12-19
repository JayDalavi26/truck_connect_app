package com.truckconnect.owner;

import com.truckconnect.booking.BookingRepository;
import com.truckconnect.common.ApiException;
import com.truckconnect.kyc.KycStatus;
import com.truckconnect.owner.OwnerDtos.*;
import com.truckconnect.security.AuthUser;
import com.truckconnect.truck.*;
import com.truckconnect.user.*;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class OwnerService {
    private final UserRepository users;
    private final TruckRepository trucks;
    private final BookingRepository bookings;

    @Transactional(readOnly = true)
    public List<DriverOption> drivers(AuthUser caller) {
        requireOwner(caller);
        Map<Long, Truck> assignments = trucks.findByDriverIsNotNull().stream()
            .collect(Collectors.toMap(t -> t.getDriver().getId(), t -> t));
        return users.findByRoleOrderByFullNameAscIdAsc(Role.DRIVER).stream().map(driver -> {
            Truck assigned = assignments.get(driver.getId());
            return new DriverOption(driver.getId(), driver.getFullName(), driver.getCity(),
                driver.getDriverTruckCategory(), assigned == null ? null : assigned.getCategory(), assigned != null);
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<OwnerTruck> fleet(AuthUser caller) {
        requireOwner(caller);
        return trucks.findByOwnerIdOrderByIdAsc(caller.id()).stream().map(this::toDto).toList();
    }

    @Transactional
    public OwnerTruck create(AuthUser caller, CreateTruckRequest request) {
        requireOwner(caller);
        if (trucks.existsByRegistration(request.registration()))
            throw ApiException.conflict("A truck with this registration already exists.");
        User owner = users.findById(caller.id()).orElseThrow(() -> ApiException.notFound("Owner not found."));
        Truck truck = new Truck();
        truck.setRegistration(request.registration());
        truck.setCategory(request.category());
        truck.setCapacityTons(request.capacityTons());
        truck.setRatePerKm(request.ratePerKm());
        truck.setOwner(owner);
        truck.setStatus(FleetStatus.AVAILABLE);
        truck.setVerification(KycStatus.NOT_SUBMITTED);
        return toDto(trucks.saveAndFlush(truck));
    }

    @Transactional
    public OwnerTruck assign(AuthUser caller, Long truckId, Long driverId) {
        requireOwner(caller);
        Long lockedDriverId = driverId != null ? driverId : trucks.findDriverIdById(truckId).orElse(null);
        User driver = lockedDriverId == null ? null : users.lockById(lockedDriverId)
            .orElseThrow(() -> ApiException.notFound("Driver not found."));
        Truck truck = trucks.lockById(truckId).orElseThrow(() -> ApiException.notFound("Truck not found."));
        if (!truck.getOwner().getId().equals(caller.id())) throw ApiException.forbidden("This truck is not in your fleet.");
        Long currentDriverId = truck.getDriver() == null ? null : truck.getDriver().getId();
        if (Objects.equals(currentDriverId, driverId)) return toDto(truck);
        if (driverId == null && !Objects.equals(currentDriverId, lockedDriverId))
            throw ApiException.conflict("The assignment changed. Refresh your fleet and retry.");
        if (driverId != null) {
            if (driver.getRole() != Role.DRIVER) throw ApiException.badRequest("Select a registered driver.");
            if (currentDriverId != null) throw ApiException.conflict("Remove the current driver before assigning another.");
            if (trucks.findByDriverId(driverId).isPresent()) throw ApiException.conflict("This driver is already assigned to another truck.");
        }
        if (truck.getStatus() == FleetStatus.ON_TRIP
            || !bookings.findReservations(truckId, lockedDriverId).isEmpty())
            throw ApiException.conflict("An active or scheduled booking prevents changing this assignment.");
        truck.setDriver(driverId == null ? null : driver);
        truck.setLocationUpdatedAt(null);
        return toDto(trucks.saveAndFlush(truck));
    }

    private void requireOwner(AuthUser caller) {
        if (caller.role() != Role.OWNER) throw ApiException.forbidden("Owner access required.");
    }

    private OwnerTruck toDto(Truck truck) {
        User driver = truck.getDriver();
        String status = switch (truck.getStatus()) {
            case AVAILABLE -> "Available";
            case ON_TRIP -> "On Trip";
            case MAINTENANCE -> "Maintenance";
        };
        return new OwnerTruck(truck.getId().toString(), truck.getRegistration(), truck.getCategory(),
            truck.getCapacityTons(), driver == null ? null : driver.getId(),
            driver == null ? null : driver.getFullName(), status, truck.getVerification().label());
    }
}
