package com.truckconnect.owner;

import com.truckconnect.owner.OwnerDtos.*;
import com.truckconnect.security.AuthUser;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/v1/owner")
@RequiredArgsConstructor
public class OwnerController {
    private final OwnerService owners;

    @GetMapping("/drivers")
    public List<DriverOption> drivers(@AuthenticationPrincipal AuthUser caller) { return owners.drivers(caller); }

    @GetMapping("/trucks")
    public List<OwnerTruck> fleet(@AuthenticationPrincipal AuthUser caller) { return owners.fleet(caller); }

    @PostMapping("/trucks")
    @ResponseStatus(HttpStatus.CREATED)
    public OwnerTruck create(@AuthenticationPrincipal AuthUser caller, @Valid @RequestBody CreateTruckRequest request) {
        return owners.create(caller, request);
    }

    @PutMapping("/trucks/{truckId}/driver")
    public OwnerTruck assign(@AuthenticationPrincipal AuthUser caller, @PathVariable Long truckId,
                             @Valid @RequestBody AssignmentRequest request) {
        return owners.assign(caller, truckId, request.driverId());
    }
}
