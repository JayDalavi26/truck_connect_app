package com.truckconnect.booking;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    @EntityGraph(attributePaths = {"customer", "driver", "truck"})
    Optional<Booking> findByReference(String reference);

    @EntityGraph(attributePaths = {"customer", "driver", "truck"})
    List<Booking> findByCustomerIdOrderByPickupDateDescIdDesc(Long customerId);

    @EntityGraph(attributePaths = {"customer", "driver", "truck"})
    List<Booking> findAllByOrderByPickupDateDescIdDesc();

    @Query(value = "select nextval('booking_ref_seq')", nativeQuery = true)
    long nextReferenceNumber();
}
