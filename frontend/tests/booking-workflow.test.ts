import assert from "node:assert/strict";
import test from "node:test";
import { recommendTruck, payloadFit, DRIVER_ACTIONS, isActiveBooking, nextIncomingRequest } from "../src/features/booking/workflow.ts";
import { bookingSchema, mapBookingSchema, parseLocationInput, pickupDateBounds } from "../src/features/booking/schemas.ts";
import { customerCallUrl, directionsUrl, navigationTarget } from "../src/features/booking/locations.ts";
import type { Truck } from "../src/types/index.ts";

function truck(id: string, capacityTons: number, distanceKm: number, verified = true): Truck {
  return { id, capacityTons, distanceKm, verified, category: "Medium Truck", registration: "MH 31 XX 1234", driverName: "Test Driver", driverRating: 4.5, trips: 10, ratePerKm: 20, etaMin: 15, image: "" };
}

test("recommendation excludes under-capacity and unverified trucks before nearest ranking", () => {
  const vehicles = [truck("small", 2, 1), truck("unverified", 9, 2, false), truck("near", 5, 3), truck("far", 4, 8)];
  assert.equal(recommendTruck(vehicles, 3)?.id, "near");
  assert.deepEqual(vehicles.map((value) => value.id), ["small", "unverified", "near", "far"]);
  assert.equal(recommendTruck(vehicles, 10), null);
  assert.equal(recommendTruck(vehicles, Number.NaN), null);
});

test("equal-distance recommendation prefers less excess capacity and accepts exact payload", () => {
  const vehicles = [truck("large", 9, 3), truck("exact", 3, 3)];
  assert.equal(recommendTruck(vehicles, 3)?.id, "exact");
  assert.match(payloadFit(vehicles[1], 3), /0.0 t spare/);
  assert.match(payloadFit(vehicles[1], 4), /cannot carry/);
});

test("accepted requests cannot progress before payment and delivery requires its own final action", () => {
  assert.equal(DRIVER_ACTIONS.Accepted, undefined);
  assert.equal(DRIVER_ACTIONS.Requested, undefined);
  assert.equal(DRIVER_ACTIONS.Loading?.status, "In Transit");
  assert.equal(DRIVER_ACTIONS["At Dropoff"]?.status, "Delivered");
  assert.equal(isActiveBooking("Accepted"), true);
  assert.equal(isActiveBooking("Loading"), true);
  assert.equal(isActiveBooking("Delivered"), false);
  assert.equal(isActiveBooking("Cancelled"), false);
});

const nextDay = pickupDateBounds().tomorrow;
const validBooking = {
  pickup: "Nagpur", destination: "Pune", date: nextDay, pickupWindowStart: "09:00", pickupWindowEnd: "11:00",
  goodsCategory: "FMCG & Retail", weightTons: 3, goodsValue: 50000, truckCategory: "Any", notes: "",
};

test("pickup windows reject equal, reversed, malformed and out-of-policy durations", () => {
  assert.equal(bookingSchema.safeParse(validBooking).success, true);
  for (const [start, end] of [["11:00", "11:00"], ["12:00", "11:00"], ["25:00", "26:00"], ["09:00", "09:29"], ["09:00", "13:01"]]) {
    assert.equal(bookingSchema.safeParse({ ...validBooking, pickupWindowStart: start, pickupWindowEnd: end }).success, false);
  }
  for (const end of ["09:30", "13:00"]) {
    assert.equal(bookingSchema.safeParse({ ...validBooking, pickupWindowEnd: end }).success, true);
  }
});

test("booking rejects invalid dates, same-city routes and impossible payload", () => {
  assert.equal(bookingSchema.safeParse({ ...validBooking, date: "2000-01-01" }).success, false);
  assert.equal(bookingSchema.safeParse({ ...validBooking, date: "2099-02-31" }).success, false);
  assert.equal(bookingSchema.safeParse({ ...validBooking, destination: "Nagpur" }).success, false);
  assert.equal(bookingSchema.safeParse({ ...validBooking, weightTons: 26 }).success, false);
});

test("scheduling uses the IST date and rejects windows beyond the horizon or already ended", (context) => {
  context.mock.timers.enable({ apis: ["Date"], now: new Date("2026-01-01T20:00:00Z") });
  assert.deepEqual(pickupDateBounds(), {
    today: "2026-01-02", tomorrow: "2026-01-03", latest: "2026-02-01",
  });
  assert.equal(bookingSchema.safeParse({ ...validBooking, date: "2026-02-02" }).success, false);
  assert.equal(bookingSchema.safeParse({ ...validBooking, date: "2026-01-02", pickupWindowStart: "01:00", pickupWindowEnd: "01:30" }).success, false);
  assert.equal(bookingSchema.safeParse({ ...validBooking, date: "2026-01-02", pickupWindowStart: "01:30", pickupWindowEnd: "02:00" }).success, true);
});

test("map booking requires valid separated pins and supports two addresses in the same city", () => {
  const mapped = { ...validBooking, pickup: "Nagpur", destination: "Nagpur",
    pickupLocation: { lat: 21.15, lng: 79.09 }, destinationLocation: { lat: 21.18, lng: 79.12 } };
  assert.equal(mapBookingSchema.safeParse(validBooking).success, false);
  assert.equal(mapBookingSchema.safeParse(mapped).success, true);
  assert.equal(mapBookingSchema.safeParse({ ...mapped, destinationLocation: mapped.pickupLocation }).success, false);
  assert.equal(mapBookingSchema.safeParse({ ...mapped, pickupLocation: { lat: 91, lng: 0 } }).success, false);
});

test("manual location input rejects empty, non-finite and out-of-range coordinates", () => {
  for (const [lat, lng] of [["", "79"], ["21", " "], ["abc", "79"], ["Infinity", "79"], ["91", "79"], ["21", "-181"]]) {
    assert.throws(() => parseLocationInput(lat, lng, "Pickup"));
  }
  assert.throws(() => parseLocationInput("21", "79", "x".repeat(301)), /300 characters/);
});

test("manual locations preserve coordinates and use them in booking validation", () => {
  const pickup = parseLocationInput(" 21.15 ", "79.09", " Nagpur city centre (approximate) ");
  const destination = parseLocationInput("21.18", "79.12", "");
  assert.deepEqual(pickup, { point: { lat: 21.15, lng: 79.09 }, address: "Nagpur city centre (approximate)" });
  assert.equal(destination.address, "21.180000, 79.120000");
  assert.deepEqual(parseLocationInput("0", "0", "").point, { lat: 0, lng: 0 });
  assert.deepEqual(parseLocationInput("-90", "180", "").point, { lat: -90, lng: 180 });
  const booking = { ...validBooking, pickup: pickup.address, destination: destination.address,
    pickupLocation: pickup.point, destinationLocation: destination.point };
  assert.equal(mapBookingSchema.safeParse(booking).success, true);
  assert.equal(mapBookingSchema.safeParse({ ...booking, destinationLocation: pickup.point }).success, false);
});

test("driver navigation switches from pickup to destination only after pickup verification", () => {
  const trip = { status: "Accepted" as const, pickup: "Pickup address", destination: "Drop address",
    pickupLocation: { lat: 21.15, lng: 79.09 }, destinationLocation: { lat: 21.18, lng: 79.12 }, pickupVerified: false };
  assert.deepEqual(navigationTarget(trip)?.point, trip.pickupLocation);
  assert.equal(navigationTarget({ ...trip, status: "At Pickup" })?.phase, "pickup");
  assert.equal(navigationTarget({ ...trip, status: "Loading", pickupVerified: true })?.phase, "destination");
  assert.equal(navigationTarget({ ...trip, status: "Loading", pickupVerified: true, destinationLocation: null }), null);
  assert.equal(navigationTarget({ ...trip, status: "Requested" }), null);
  assert.equal(navigationTarget({ ...trip, status: "Delivered", pickupVerified: true }), null);
  const url = new URL(directionsUrl(trip.destinationLocation));
  assert.equal(url.origin, "https://www.google.com");
  assert.equal(url.searchParams.get("destination"), "21.18,79.12");
  assert.equal(url.searchParams.get("dir_action"), "navigate");
});

test("incoming alert stays on its current request when polling adds another offer", () => {
  const current = { reference: "TC-1", status: "Requested" as const };
  const next = { reference: "TC-2", status: "Requested" as const };
  assert.equal(nextIncomingRequest([next, current], current.reference), current);
  assert.equal(nextIncomingRequest([current, next], null), current);
});

test("incoming alert advances only when its offer is resolved or withdrawn", () => {
  const next = { reference: "TC-2", status: "Requested" as const };
  for (const status of ["Accepted", "Cancelled", "Delivered"] as const)
    assert.equal(nextIncomingRequest([{ reference: "TC-1", status }, next], "TC-1"), next);
  assert.equal(nextIncomingRequest([next], "TC-1"), next);
  assert.equal(nextIncomingRequest([], "TC-1"), null);
});

test("customer calls use dialable numbers and never masked or unsafe contact text", () => {
  assert.equal(customerCallUrl("+919000000002"), "tel:+919000000002");
  for (const phone of [null, undefined, "", "+91 90XXX XXX02", "javascript:alert(1)", "123"])
    assert.equal(customerCallUrl(phone), null);
});
