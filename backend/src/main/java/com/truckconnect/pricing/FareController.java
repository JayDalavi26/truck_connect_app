package com.truckconnect.pricing;

import com.truckconnect.common.ApiException;
import com.truckconnect.geo.CityDirectory;
import com.truckconnect.geo.GeoPoint;
import com.truckconnect.truck.Truck;
import com.truckconnect.truck.TruckRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/fares")
@RequiredArgsConstructor
public class FareController {
    public record EstimateRequest(@NotNull Long truckId, @NotBlank String pickup, @NotBlank String destination,
                                  @Valid GeoPoint pickupLocation, @Valid GeoPoint destinationLocation) {}

    private final FareService fares;
    private final TruckRepository trucks;

    @PostMapping("/estimate")
    public FareBreakdown estimate(@Valid @RequestBody EstimateRequest req) {
        Truck t = trucks.findById(req.truckId()).orElseThrow(() -> ApiException.notFound("Truck not found."));
        return fares.calculate(t.getRatePerKm(), t.getCapacityTons(),
            GeoPoint.routeKm(req.pickup(), req.destination(), req.pickupLocation(), req.destinationLocation()));
    }
}
