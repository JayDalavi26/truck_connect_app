package com.truckconnect.geo;

import java.util.Map;

/** Approximate city centres. Mirrors the frontend's catalog until a routing provider is integrated. */
public final class CityDirectory {
    private static final Map<String, double[]> CITIES = Map.of(
        "Nagpur", new double[]{21.15, 79.09},
        "Pune", new double[]{18.52, 73.86},
        "Mumbai", new double[]{19.08, 72.88},
        "Hyderabad", new double[]{17.39, 78.49},
        "Bengaluru", new double[]{12.97, 77.59},
        "Nashik", new double[]{20.0, 73.79},
        "Aurangabad", new double[]{19.88, 75.34},
        "Solapur", new double[]{17.66, 75.91});

    private CityDirectory() {}

    public static boolean exists(String city) { return CITIES.containsKey(city); }

    public static double[] coords(String city) { return CITIES.get(city); }

    public static double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double h = Math.pow(Math.sin(dLat / 2), 2)
            + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2)) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)));
    }

    /** Straight-line distance multiplied by a 1.3 road factor, rounded to whole kilometres. */
    public static int tripKm(String from, String to) {
        double[] a = CITIES.get(from);
        double[] b = CITIES.get(to);
        return (int) Math.floor(haversineKm(a[0], a[1], b[0], b[1]) * 1.3 + 0.5);
    }
}
