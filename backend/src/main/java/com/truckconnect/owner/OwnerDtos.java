package com.truckconnect.owner;

import java.math.BigDecimal;
import java.util.Locale;
import jakarta.validation.constraints.*;

public final class OwnerDtos {
    private OwnerDtos() {}

    public record DriverOption(Long id, String name, String city, String truckCategory,
                               String assignedTruckCategory, boolean assigned) {}
    public record OwnerTruck(String id, String registration, String category, BigDecimal capacityTons,
                             Long driverId, String driver, String status, String verification) {}
    public record AssignmentRequest(@Positive Long driverId) {}
    public record CreateTruckRequest(
        @NotBlank @Pattern(regexp = "^[A-Z]{2} \\d{2} [A-Z]{1,2} \\d{4}$", message = "Use the format MH 31 AB 1234")
        String registration,
        @NotBlank @Pattern(regexp = "Mini Truck|Pickup Truck|Light Commercial Vehicle|Medium Truck|Heavy Truck|Container Truck",
            message = "Select a supported truck category") String category,
        @NotNull @DecimalMin(value = "0", inclusive = false) @DecimalMax("40")
        @Digits(integer = 2, fraction = 2) BigDecimal capacityTons,
        @NotNull @Positive Integer ratePerKm
    ) {
        public CreateTruckRequest {
            if (registration != null) registration = registration.trim().toUpperCase(Locale.ROOT);
        }
    }
}
