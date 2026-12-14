package com.truckconnect.booking;

import com.truckconnect.booking.BookingDtos.*;
import com.truckconnect.security.AuthUser;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class BookingController {
    private final BookingService bookings;

    @PostMapping("/api/v1/bookings")
    @ResponseStatus(HttpStatus.CREATED)
    public BookingDetail create(@AuthenticationPrincipal AuthUser caller, @Valid @RequestBody CreateBookingRequest req,
                                @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        return bookings.create(caller, req, idempotencyKey);
    }

    @PostMapping("/api/v1/bookings/{reference}/cancel")
    public BookingDetail cancel(@AuthenticationPrincipal AuthUser caller, @PathVariable String reference) {
        return bookings.cancel(caller, reference);
    }

    @PostMapping("/api/v1/bookings/{reference}/advance-payment")
    public BookingDetail payAdvance(@AuthenticationPrincipal AuthUser caller, @PathVariable String reference) {
        return bookings.payAdvance(caller, reference);
    }

    @GetMapping("/api/v1/bookings/mine")
    public List<BookingSummary> mine(@AuthenticationPrincipal AuthUser caller) { return bookings.mine(caller); }

    @GetMapping("/api/v1/bookings/{reference}")
    public BookingDetail get(@AuthenticationPrincipal AuthUser caller, @PathVariable String reference) {
        return bookings.load(reference, caller);
    }

    @GetMapping("/api/v1/admin/bookings")
    public List<BookingSummary> adminList(@RequestParam(required = false) String status, @RequestParam(required = false) String q) {
        return bookings.adminSearch(status, q);
    }
}
