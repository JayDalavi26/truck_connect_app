package com.truckconnect.booking;

public enum BookingStatus {
    REQUESTED("Requested"), CONFIRMED("Confirmed"), IN_TRANSIT("In Transit"), DELIVERED("Delivered"), CANCELLED("Cancelled");

    private final String label;
    BookingStatus(String label) { this.label = label; }
    public String label() { return label; }
}
