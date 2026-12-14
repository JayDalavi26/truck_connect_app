package com.truckconnect.booking;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.reference = :reference")
    Optional<Booking> lockByReference(String reference);

    Optional<Booking> findByCustomerIdAndIdempotencyKey(Long customerId, String idempotencyKey);

    List<Booking> findByDriverIdOrderByPickupDateDescIdDesc(Long driverId);
    List<Booking> findByStatusAndBroadcastTrueOrderByIdDesc(BookingStatus status);

    @Query("select b from Booking b where (b.truck.id = :truckId or b.driver.id = :driverId) "
        + "and b.status not in (com.truckconnect.booking.BookingStatus.REQUESTED, "
        + "com.truckconnect.booking.BookingStatus.DELIVERED, com.truckconnect.booking.BookingStatus.CANCELLED)")
    List<Booking> findReservations(Long truckId, Long driverId);
    @EntityGraph(attributePaths = {"customer", "driver", "truck"})
    Optional<Booking> findByReference(String reference);

    @EntityGraph(attributePaths = {"customer", "driver", "truck"})
    List<Booking> findByCustomerIdOrderByPickupDateDescIdDesc(Long customerId);

    @EntityGraph(attributePaths = {"customer", "driver", "truck"})
    List<Booking> findAllByOrderByPickupDateDescIdDesc();

    @Query(value = "select nextval('booking_ref_seq')", nativeQuery = true)
    long nextReferenceNumber();
}
