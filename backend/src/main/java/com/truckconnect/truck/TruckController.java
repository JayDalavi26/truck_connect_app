package com.truckconnect.truck;

import com.truckconnect.truck.TruckService.TruckDto;
import com.truckconnect.geo.GeoPoint;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/trucks")
@RequiredArgsConstructor
public class TruckController {
    private final TruckService trucks;

    @GetMapping("/available")
    public List<TruckDto> available(@RequestParam String pickup,
                                    @RequestParam(defaultValue = "0") BigDecimal weightTons,
                                    @RequestParam(defaultValue = "Any") String category,
                                    @RequestParam(required = false) LocalDate pickupDate,
                                    @RequestParam(required = false) String pickupWindowStart,
                                    @RequestParam(required = false) String pickupWindowEnd,
                                    @RequestParam(required = false) String destination,
                                    @RequestParam(required = false) Double pickupLat,
                                    @RequestParam(required = false) Double pickupLng,
                                    @RequestParam(required = false) Double destinationLat,
                                    @RequestParam(required = false) Double destinationLng) {
        return trucks.search(pickup, weightTons, category, pickupDate, pickupWindowStart, pickupWindowEnd, destination,
            pickupLat == null && pickupLng == null ? null : new GeoPoint(pickupLat, pickupLng),
            destinationLat == null && destinationLng == null ? null : new GeoPoint(destinationLat, destinationLng));
    }
}
