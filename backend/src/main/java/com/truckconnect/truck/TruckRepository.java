package com.truckconnect.truck;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TruckRepository extends JpaRepository<Truck, Long> {
    @EntityGraph(attributePaths = "driver")
    List<Truck> findByStatusAndDriverIsNotNull(FleetStatus status);
}
