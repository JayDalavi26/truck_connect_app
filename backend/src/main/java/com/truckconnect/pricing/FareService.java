package com.truckconnect.pricing;

import java.math.BigDecimal;
import org.springframework.stereotype.Service;

/** Authoritative fare model. The frontend's lib/fare.ts mirrors it for instant previews. */
@Service
public class FareService {
    private static final long BASE_FARE = 1500;
    private static final long ADDITIONAL = 300;

    public FareBreakdown calculate(int ratePerKm, BigDecimal capacityTons, int distanceKm) {
        long distanceCharge = Math.round((double) distanceKm * ratePerKm);
        long loading = capacityTons.compareTo(BigDecimal.valueOf(9)) >= 0 ? 2500 : 800;
        long toll = Math.round(distanceKm * 2.2);
        long total = BASE_FARE + distanceCharge + loading + toll + ADDITIONAL;
        long advance = Math.round(total * 0.2);
        return new FareBreakdown(BASE_FARE, distanceKm, ratePerKm, distanceCharge, loading, toll, ADDITIONAL,
            total, advance, total - advance);
    }
}
