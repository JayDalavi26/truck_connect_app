package com.truckconnect.truck;

import com.truckconnect.common.ApiException;
import com.truckconnect.geo.CityDirectory;
import com.truckconnect.kyc.KycStatus;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TruckService {
    private static final double SEARCH_RADIUS_KM = 50;

    public record TruckDto(String id, String category, String registration, String driverName, double driverRating,
                           int trips, double distanceKm, double capacityTons, int ratePerKm, int etaMin,
                           boolean verified, String image) {}

    private final TruckRepository trucks;

    /** Available trucks with a driver, within the search radius of the pickup city, nearest first. */
    @Transactional(readOnly = true)
    public List<TruckDto> search(String pickup, BigDecimal minCapacity, String category) {
        if (!CityDirectory.exists(pickup)) throw ApiException.badRequest("We don’t serve that pickup city yet.");
        double[] p = CityDirectory.coords(pickup);
        boolean anyCategory = category == null || category.isBlank() || category.equals("Any");

        return trucks.findByStatusAndDriverIsNotNull(FleetStatus.AVAILABLE).stream()
            .filter(t -> t.getCapacityTons().compareTo(minCapacity) >= 0)
            .filter(t -> anyCategory || t.getCategory().equals(category))
            .map(t -> new Object[]{t, CityDirectory.haversineKm(p[0], p[1], t.getCurrentLat(), t.getCurrentLng())})
            .filter(pair -> (double) pair[1] <= SEARCH_RADIUS_KM)
            .sorted(Comparator.comparingDouble(pair -> (double) pair[1]))
            .map(pair -> toDto((Truck) pair[0], (double) pair[1]))
            .toList();
    }

    public static TruckDto toDto(Truck t, double distanceKm) {
        double rounded = Math.round(distanceKm * 10) / 10.0;
        int eta = (int) Math.round(distanceKm / 30 * 60) + 10;
        return new TruckDto(String.valueOf(t.getId()), t.getCategory(), maskRegistration(t.getRegistration()),
            t.getDriver().getFullName(), t.getDriver().getRating() == null ? 0 : t.getDriver().getRating().doubleValue(),
            t.getDriver().getCompletedTrips(), rounded, t.getCapacityTons().doubleValue(), t.getRatePerKm(), eta,
            t.getVerification() == KycStatus.VERIFIED, t.getImageUrl());
    }

    /** "MH 31 FC 2042" becomes "MH 31 •• ••42". */
    public static String maskRegistration(String reg) {
        String[] parts = reg.split(" ");
        if (parts.length != 4) return reg;
        return parts[0] + " " + parts[1] + " •• ••" + parts[3].substring(Math.max(0, parts[3].length() - 2));
    }
}
