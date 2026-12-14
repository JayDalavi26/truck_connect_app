package com.truckconnect.booking;

import com.truckconnect.common.ApiException;
import com.truckconnect.geo.CityDirectory;
import java.time.*;
import java.time.format.DateTimeParseException;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class BookingSchedule {
    public static final ZoneId ZONE = ZoneId.of("Asia/Kolkata");
    private final BookingRepository bookings;
    private final Clock clock;

    public record Window(Instant start, Instant end) {}

    public Window validate(LocalDate date, String start, String end, String pickup, String destination) {
        int km = com.truckconnect.geo.GeoPoint.routeKm(pickup, destination, null, null);
        return validate(date, start, end, km);
    }

    public Window validate(LocalDate date, String start, String end, int km) {
        if (date == null || date.isBefore(LocalDate.now(clock)) || date.isAfter(LocalDate.now(clock).plusDays(30)))
            throw ApiException.badRequest("Choose a pickup date within the next 30 days.");
        Window window = window(date, start, end, km);
        if (!date.atTime(parse(end)).atZone(ZONE).toInstant().isAfter(clock.instant()))
            throw ApiException.badRequest("The pickup window has already ended.");
        return window;
    }

    public Window window(LocalDate date, String start, String end, int km) {
        LocalTime from = parse(start);
        LocalTime to = parse(end);
        long minutes = Duration.between(from, to).toMinutes();
        if (minutes < 30 || minutes > 240)
            throw ApiException.badRequest("Pickup windows must be 30 minutes to 4 hours, within one day.");
        return new Window(date.atTime(from).atZone(ZONE).toInstant(),
            date.atTime(to).atZone(ZONE).toInstant().plusSeconds(((long) Math.ceil(km / 35.0 * 60) + 120) * 60));
    }

    public boolean available(Long truckId, Long driverId, Long exceptBooking, Window requested) {
        return bookings.findReservations(truckId, driverId).stream()
            .filter(b -> !Objects.equals(b.getId(), exceptBooking))
            .noneMatch(b -> overlaps(requested, window(b.getPickupDate(), b.getPickupWindowStart(),
                b.getPickupWindowEnd(), b.getDistanceKm()))
                // A late unfinished trip must not silently release its resources.
                || (isUnderway(b) && !window(b.getPickupDate(), b.getPickupWindowStart(),
                    b.getPickupWindowEnd(), b.getDistanceKm()).end().isAfter(clock.instant())));
    }

    private boolean isUnderway(Booking b) {
        return b.getStatus() == BookingStatus.AT_PICKUP || b.getStatus() == BookingStatus.LOADING
            || b.getStatus() == BookingStatus.IN_TRANSIT || b.getStatus() == BookingStatus.AT_DROPOFF;
    }

    private boolean overlaps(Window a, Window b) {
        return a.start().isBefore(b.end()) && b.start().isBefore(a.end());
    }

    private LocalTime parse(String value) {
        if (value == null || !value.matches("\\d{2}:\\d{2}"))
            throw ApiException.badRequest("Pickup window times must use HH:mm.");
        try {
            return LocalTime.parse(value);
        } catch (DateTimeParseException e) {
            throw ApiException.badRequest("Pickup window times must use valid HH:mm.");
        }
    }
}
