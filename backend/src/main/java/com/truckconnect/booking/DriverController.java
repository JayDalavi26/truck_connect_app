package com.truckconnect.booking;

import com.truckconnect.booking.BookingDtos.*;
import com.truckconnect.security.AuthUser;
import com.truckconnect.geo.GeoPoint;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/driver")
@RequiredArgsConstructor
public class DriverController {
    private final BookingService bookings;

    @GetMapping("/workspace")
    public DriverWorkspace workspace(@AuthenticationPrincipal AuthUser caller) { return bookings.workspace(caller); }

    @PutMapping("/availability")
    public DriverWorkspace availability(@AuthenticationPrincipal AuthUser caller, @Valid @RequestBody AvailabilityRequest req) {
        return bookings.availability(caller, req.online());
    }

    @PutMapping("/location")
    public DriverWorkspace location(@AuthenticationPrincipal AuthUser caller, @Valid @RequestBody GeoPoint point) {
        return bookings.location(caller, point);
    }

    @PostMapping("/bookings/{reference}/accept")
    public BookingDetail accept(@AuthenticationPrincipal AuthUser caller, @PathVariable String reference) {
        return bookings.accept(caller, reference);
    }

    @PostMapping("/bookings/{reference}/reject")
    public BookingDetail reject(@AuthenticationPrincipal AuthUser caller, @PathVariable String reference) {
        return bookings.reject(caller, reference);
    }

    @PostMapping("/bookings/{reference}/progress")
    public BookingDetail progress(@AuthenticationPrincipal AuthUser caller, @PathVariable String reference,
                                  @Valid @RequestBody ProgressRequest req) {
        return bookings.progress(caller, reference, req);
    }
}
