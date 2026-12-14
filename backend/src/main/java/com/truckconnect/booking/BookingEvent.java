package com.truckconnect.booking;

import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "booking_events")
@Getter @NoArgsConstructor
public class BookingEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "booking_id")
    private Booking booking;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private BookingStatus status;
    @Column(nullable = false)
    private Instant at;

    public BookingEvent(Booking booking, BookingStatus status, Instant at) {
        this.booking = booking;
        this.status = status;
        this.at = at;
    }
}
