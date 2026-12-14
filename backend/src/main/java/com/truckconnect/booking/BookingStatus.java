package com.truckconnect.booking;

public enum BookingStatus {
    REQUESTED("Requested"), ACCEPTED("Accepted"), CONFIRMED("Confirmed"), AT_PICKUP("At Pickup"),
    LOADING("Loading"), IN_TRANSIT("In Transit"), AT_DROPOFF("At Dropoff"), DELIVERED("Delivered"), CANCELLED("Cancelled");

    private final String label;
    BookingStatus(String label) { this.label = label; }
    public String label() { return label; }
}
