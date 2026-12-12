package com.truckconnect.pricing;

public record FareBreakdown(long baseFare, int distanceKm, int ratePerKm, long distanceCharge, long loading,
                            long toll, long additional, long total, long advance, long remaining) {}
