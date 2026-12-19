export type Role = "customer" | "driver" | "owner" | "admin";

export type TruckCategory =
  | "Mini Truck"
  | "Pickup Truck"
  | "Light Commercial Vehicle"
  | "Medium Truck"
  | "Heavy Truck"
  | "Container Truck";

export type BookingStatus = "Requested" | "Accepted" | "Confirmed" | "At Pickup" | "Loading" | "In Transit" | "At Dropoff" | "Delivered" | "Cancelled";
export type KycStatus = "Not Submitted" | "Pending" | "Verified" | "Rejected" | "Resubmission Required";
export type FleetStatus = "Available" | "On Trip" | "Maintenance";

export interface Truck {
  id: string;
  category: TruckCategory;
  registration: string;
  driverName: string;
  driverRating: number;
  trips: number;
  distanceKm: number;
  capacityTons: number;
  ratePerKm: number;
  etaMin: number;
  verified: boolean;
  image: string;
}

export interface Booking {
  id: string;
  customer: string;
  pickup: string;
  destination: string;
  truck: TruckCategory;
  driver: string;
  fare: number;
  status: BookingStatus;
  date: string;
}

export interface BookingSearch {
  pickup: string;
  destination: string;
  goodsCategory: string;
  weightTons: number;
  date: string;
  goodsValue: number;
  truckCategory: string;
  notes: string;
  tripKm: number;
  pickupWindowStart?: string;
  pickupWindowEnd?: string;
  pickupLocation?: GeoPoint;
  destinationLocation?: GeoPoint;
}

export interface GeoPoint { lat: number; lng: number }

export interface FareBreakdown {
  baseFare: number;
  distanceKm: number;
  ratePerKm: number;
  distanceCharge: number;
  loading: number;
  toll: number;
  additional: number;
  total: number;
  advance: number;
  remaining: number;
}

export interface DriverRequest {
  id: string;
  pickup: string;
  destination: string;
  distanceKm: number;
  goods: string;
  weightTons: number;
  fare: number;
  customer: string;
  customerRating: number;
}

export interface KycDocument {
  id: string;
  applicant: string;
  role: "Driver" | "Truck Owner";
  docType: string;
  submitted: string;
  status: KycStatus;
}

export interface OwnerTruck {
  id: string;
  registration: string;
  category: TruckCategory;
  capacityTons: number;
  driver: string | null;
  driverId?: number | null;
  status: FleetStatus;
  verification: KycStatus;
}

export interface OwnerDriver {
  id: number;
  name: string;
  city: string | null;
  truckCategory: string | null;
  assignedTruckCategory: string | null;
  assigned: boolean;
}

export interface PartyDto {
  name: string;
  detail: string;
  extra: string | null;
}

export interface BookingDetail {
  reference: string;
  status: BookingStatus;
  pickup: string;
  destination: string;
  pickupDate: string;
  goodsCategory: string;
  weightTons: number;
  goodsValue: number;
  notes: string | null;
  customer: PartyDto;
  driver: PartyDto;
  truck: PartyDto;
  fare: FareBreakdown;
  advancePaid: boolean;
  pickupWindowStart: string;
  pickupWindowEnd: string;
  deliveryCode: string | null;
  timeline: { status: BookingStatus; at: string }[];
  pickupLocation: GeoPoint | null;
  destinationLocation: GeoPoint | null;
  pickupCode: string | null;
  pickupVerified: boolean;
  broadcast: boolean;
  customerPhone?: string | null;
}

export interface DriverWorkspace {
  online: boolean;
  bookings: BookingDetail[];
  location: GeoPoint | null;
  locationUpdatedAt: string | null;
}
