package com.truckconnect.payment;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    boolean existsByBookingIdAndType(Long bookingId, PaymentType type);
}
