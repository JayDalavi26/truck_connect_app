package com.truckconnect.geo;

import com.truckconnect.common.ApiException;
import jakarta.validation.constraints.*;

public record GeoPoint(@NotNull @DecimalMin("-90") @DecimalMax("90") Double lat,
                       @NotNull @DecimalMin("-180") @DecimalMax("180") Double lng) {
    public void validate() {
        if (lat == null || lng == null || !Double.isFinite(lat) || !Double.isFinite(lng)
            || lat < -90 || lat > 90 || lng < -180 || lng > 180)
            throw ApiException.badRequest("Choose a valid map location.");
    }

    public static int routeKm(String pickup, String destination, GeoPoint from, GeoPoint to) {
        if (from == null && to == null) {
            if (!CityDirectory.exists(pickup) || !CityDirectory.exists(destination) || pickup.equals(destination))
                throw ApiException.badRequest("Choose two different supported cities or pin both locations.");
            return CityDirectory.tripKm(pickup, destination);
        }
        if (from == null || to == null) throw ApiException.badRequest("Pin both pickup and destination.");
        from.validate();
        to.validate();
        double km = CityDirectory.haversineKm(from.lat, from.lng, to.lat, to.lng);
        if (km < 0.1) throw ApiException.badRequest("Pickup and destination must be at least 100 metres apart.");
        return Math.max(1, (int) Math.round(km * 1.3));
    }
}
