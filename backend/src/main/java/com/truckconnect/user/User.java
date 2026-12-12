package com.truckconnect.user;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter @Setter @NoArgsConstructor
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, unique = true)
    private String mobile;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    private String city;

    @Column(name = "company_name")
    private String companyName;

    @Column(name = "preferred_goods")
    private String preferredGoods;

    @Column(name = "driver_truck_category")
    private String driverTruckCategory;

    private BigDecimal rating;

    @Column(name = "completed_trips", nullable = false)
    private int completedTrips;

    @Column(nullable = false)
    private boolean online;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;
}
