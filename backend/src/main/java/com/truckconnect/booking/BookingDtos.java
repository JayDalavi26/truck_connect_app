package com.truckconnect.booking;

import com.truckconnect.pricing.FareBreakdown;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public final class BookingDtos {
    private BookingDtos() {}

    public record CreateBookingRequest(
        @NotNull(message = "Select a truck") Long truckId,
        @NotBlank(message = "Select a pickup city") String pickup,
        @NotBlank(message = "Select a delivery city") String destination,
        @NotNull(message = "Choose a pickup date") @FutureOrPresent(message = "Pickup date can’t be in the past") LocalDate pickupDate,
        @NotBlank(message = "Select the goods type") String goodsCategory,
        @NotNull @Positive(message = "Weight must be more than 0") @DecimalMax(value = "25", message = "Maximum load is 25 tonnes") BigDecimal weightTons,
        @NotNull @Min(value = 1000, message = "Declared value must be at least ₹1,000") Long goodsValue,
        @Size(max = 300, message = "Keep instructions under 300 characters") String notes) {}

    /** Shape used by the dashboards' tables. Matches the frontend's Booking type. */
    public record BookingSummary(String id, String customer, String pickup, String destination, String truck,
                                 String driver, long fare, String status, String date) {}

    public record PartyDto(String name, String detail, String extra) {}

    public record BookingDetail(String reference, String status, String pickup, String destination, String pickupDate,
                                String goodsCategory, double weightTons, long goodsValue, String notes,
                                PartyDto customer, PartyDto driver, PartyDto truck, FareBreakdown fare,
                                boolean advancePaid) {}
}
