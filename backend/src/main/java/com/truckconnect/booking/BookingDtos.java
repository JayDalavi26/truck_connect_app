package com.truckconnect.booking;

import com.truckconnect.pricing.FareBreakdown;
import com.truckconnect.geo.GeoPoint;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class BookingDtos {
    private BookingDtos() {}

    public record CreateBookingRequest(
        @NotNull(message = "Select a truck") Long truckId,
        @NotBlank @Size(max = 300) String pickup,
        @NotBlank @Size(max = 300) String destination,
        @NotNull(message = "Choose a pickup date") LocalDate pickupDate,
        @NotBlank(message = "Select the goods type") String goodsCategory,
        @NotNull @Positive(message = "Weight must be more than 0") @DecimalMax(value = "25", message = "Maximum load is 25 tonnes") BigDecimal weightTons,
        @NotNull @Min(value = 1000, message = "Declared value must be at least ₹1,000") Long goodsValue,
        @Size(max = 300, message = "Keep instructions under 300 characters") String notes,
        String pickupWindowStart, String pickupWindowEnd,
        @Valid GeoPoint pickupLocation, @Valid GeoPoint destinationLocation, String truckCategory) {
        public CreateBookingRequest(Long truckId, String pickup, String destination, LocalDate pickupDate,
                                    String goodsCategory, BigDecimal weightTons, Long goodsValue, String notes,
                                    String pickupWindowStart, String pickupWindowEnd) {
            this(truckId, pickup, destination, pickupDate, goodsCategory, weightTons, goodsValue, notes,
                pickupWindowStart, pickupWindowEnd, null, null, null);
        }
        public CreateBookingRequest {
            pickupWindowStart = pickupWindowStart == null ? "09:00" : pickupWindowStart;
            pickupWindowEnd = pickupWindowEnd == null ? "11:00" : pickupWindowEnd;
        }
    }

    public record TimelineEntry(String status, String at) {}
    public record DriverWorkspace(boolean online, List<BookingDetail> bookings, GeoPoint location, String locationUpdatedAt) {}
    public record AvailabilityRequest(@NotNull Boolean online) {}
    public record ProgressRequest(@NotBlank String status, String deliveryCode, String pickupCode) {
        public ProgressRequest(String status, String deliveryCode) { this(status, deliveryCode, null); }
    }

    /** Shape used by the dashboards' tables. Matches the frontend's Booking type. */
    public record BookingSummary(String id, String customer, String pickup, String destination, String truck,
                                 String driver, long fare, String status, String date) {}

    public record PartyDto(String name, String detail, String extra) {}

    public record BookingDetail(String reference, String status, String pickup, String destination, String pickupDate,
                                String goodsCategory, double weightTons, long goodsValue, String notes,
                                PartyDto customer, PartyDto driver, PartyDto truck, FareBreakdown fare,
                                boolean advancePaid, String pickupWindowStart, String pickupWindowEnd,
                                String deliveryCode, List<TimelineEntry> timeline,
                                GeoPoint pickupLocation, GeoPoint destinationLocation, String pickupCode,
                                boolean pickupVerified, boolean broadcast, String customerPhone) {}
}
