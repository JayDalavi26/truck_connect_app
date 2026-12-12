package com.truckconnect.booking;

import com.truckconnect.truck.Truck;
import com.truckconnect.user.User;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "bookings")
@Getter @Setter @NoArgsConstructor
public class Booking {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "customer_id")
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "truck_id")
    private Truck truck;

    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "driver_id")
    private User driver;

    @Column(name = "pickup_city", nullable = false) private String pickupCity;
    @Column(name = "destination_city", nullable = false) private String destinationCity;
    @Column(name = "pickup_date", nullable = false) private LocalDate pickupDate;
    @Column(name = "goods_category", nullable = false) private String goodsCategory;
    @Column(name = "weight_tons", nullable = false) private BigDecimal weightTons;
    @Column(name = "goods_value", nullable = false) private long goodsValue;
    private String notes;

    @Column(name = "distance_km", nullable = false) private int distanceKm;
    @Column(name = "base_fare", nullable = false) private long baseFare;
    @Column(name = "rate_per_km", nullable = false) private int ratePerKm;
    @Column(name = "distance_charge", nullable = false) private long distanceCharge;
    @Column(name = "loading_charge", nullable = false) private long loadingCharge;
    @Column(name = "toll_charge", nullable = false) private long tollCharge;
    @Column(name = "additional_charge", nullable = false) private long additionalCharge;
    @Column(name = "total_fare", nullable = false) private long totalFare;
    @Column(name = "advance_amount", nullable = false) private long advanceAmount;
    @Column(name = "remaining_amount", nullable = false) private long remainingAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private BookingStatus status;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;
}
