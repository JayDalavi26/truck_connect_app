package com.truckconnect.truck;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;
import java.util.Optional;

public interface TruckRepository extends JpaRepository<Truck, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from Truck t where t.id = :id")
    Optional<Truck> lockById(Long id);
    @EntityGraph(attributePaths = "driver")
    List<Truck> findByStatusAndDriverIsNotNull(FleetStatus status);
    Optional<Truck> findByDriverId(Long driverId);
    boolean existsByRegistration(String registration);
    @EntityGraph(attributePaths = "driver")
    List<Truck> findByOwnerIdOrderByIdAsc(Long ownerId);
    @EntityGraph(attributePaths = "driver")
    List<Truck> findByDriverIsNotNull();
    @Query("select t.driver.id from Truck t where t.id = :id")
    Optional<Long> findDriverIdById(Long id);
}
