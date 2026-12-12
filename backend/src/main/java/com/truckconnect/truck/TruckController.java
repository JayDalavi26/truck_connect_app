package com.truckconnect.truck;

import com.truckconnect.truck.TruckService.TruckDto;
import java.math.BigDecimal;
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
                                    @RequestParam(defaultValue = "Any") String category) {
        return trucks.search(pickup, weightTons, category);
    }
}
