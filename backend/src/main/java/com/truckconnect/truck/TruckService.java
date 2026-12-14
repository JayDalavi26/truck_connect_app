package com.truckconnect.truck;

import com.truckconnect.common.ApiException;
import com.truckconnect.geo.CityDirectory;
import com.truckconnect.geo.GeoPoint;
import com.truckconnect.kyc.KycStatus;
import com.truckconnect.booking.BookingSchedule;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.Clock;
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
    private final BookingSchedule schedule;
    private final Clock clock;

    /** Available trucks with a driver, within the search radius of the pickup city, nearest first. */
    @Transactional(readOnly = true)
    public List<TruckDto> search(String pickup, BigDecimal minCapacity, String category, LocalDate pickupDate,
                                String pickupWindowStart, String pickupWindowEnd, String destination) {
        return search(pickup, minCapacity, category, pickupDate, pickupWindowStart, pickupWindowEnd, destination, null, null);
    }

    @Transactional(readOnly = true)
    public List<TruckDto> search(String pickup, BigDecimal minCapacity, String category, LocalDate pickupDate,
                                String pickupWindowStart, String pickupWindowEnd, String destination,
                                GeoPoint pickupLocation, GeoPoint destinationLocation) {
        if (pickupLocation == null && !CityDirectory.exists(pickup))
            throw ApiException.badRequest("Pin a pickup location or choose a supported city.");
        int km = destination != null ? GeoPoint.routeKm(pickup, destination, pickupLocation, destinationLocation) : 0;
        if (pickupLocation != null) {
            pickupLocation.validate();
            if (destinationLocation == null) throw ApiException.badRequest("Pin both pickup and destination.");
        }
        if (minCapacity == null || minCapacity.signum() < 0 || minCapacity.compareTo(BigDecimal.valueOf(25)) > 0)
            throw ApiException.badRequest("Payload must be between 0 and 25 tonnes.");
        BookingSchedule.Window window = null;
        if (pickupDate != null || pickupWindowStart != null || pickupWindowEnd != null) {
            if (pickupDate == null || destination == null)
                throw ApiException.badRequest("Scheduled discovery requires pickupDate and destination.");
            window = schedule.validate(pickupDate, pickupWindowStart == null ? "09:00" : pickupWindowStart,
                pickupWindowEnd == null ? "11:00" : pickupWindowEnd, km);
        }
        BookingSchedule.Window requestedWindow = window;
        double[] p = pickupLocation == null ? CityDirectory.coords(pickup) : new double[]{pickupLocation.lat(), pickupLocation.lng()};
        boolean anyCategory = category == null || category.isBlank() || category.equals("Any");

        return trucks.findByStatusAndDriverIsNotNull(FleetStatus.AVAILABLE).stream()
            .filter(t -> t.getVerification() == KycStatus.VERIFIED && t.getDriver().isOnline())
            .filter(t -> pickupLocation == null || (t.getLocationUpdatedAt() != null
                && !t.getLocationUpdatedAt().isBefore(clock.instant().minusSeconds(300))))
            .filter(t -> t.getCapacityTons().compareTo(minCapacity) >= 0)
            .filter(t -> anyCategory || t.getCategory().equals(category))
            .filter(t -> requestedWindow == null || schedule.available(t.getId(), t.getDriver().getId(), null, requestedWindow))
            .map(t -> new Object[]{t, CityDirectory.haversineKm(p[0], p[1], t.getCurrentLat(), t.getCurrentLng())})
            .filter(pair -> (double) pair[1] <= (pickupLocation == null ? SEARCH_RADIUS_KM : com.truckconnect.booking.BookingService.DISPATCH_RADIUS_KM))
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
