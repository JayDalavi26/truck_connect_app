import type { Booking, DriverRequest, KycDocument, KycStatus, OwnerTruck, Truck } from "@/types";

/** All figures below are illustrative demo data. */
const img = (id: string, w = 800) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;
export const HERO_IMAGE = img("photo-1519003722824-194d4455a60c", 1600);
const IMG_A = img("photo-1601584115197-04ecc0da31d7");
const IMG_B = img("photo-1519003722824-194d4455a60c");
const IMG_C = img("photo-1586528116311-ad8dd3c8310d");

export const TRUCKS: Truck[] = [
  { id: "t1", category: "Mini Truck", registration: "MH 31 •• ••42", driverName: "Ramesh Pawar", driverRating: 4.8, trips: 412, distanceKm: 3.2, capacityTons: 1.5, ratePerKm: 18, etaMin: 25, verified: true, image: IMG_A },
  { id: "t2", category: "Pickup Truck", registration: "MH 12 •• ••87", driverName: "Sunil Jadhav", driverRating: 4.6, trips: 288, distanceKm: 5.8, capacityTons: 2, ratePerKm: 22, etaMin: 35, verified: true, image: IMG_C },
  { id: "t3", category: "Light Commercial Vehicle", registration: "MH 14 •• ••19", driverName: "Imran Shaikh", driverRating: 4.9, trips: 603, distanceKm: 7.1, capacityTons: 4, ratePerKm: 28, etaMin: 40, verified: true, image: IMG_B },
  { id: "t4", category: "Medium Truck", registration: "TS 09 •• ••55", driverName: "Venkat Reddy", driverRating: 4.7, trips: 351, distanceKm: 9.4, capacityTons: 9, ratePerKm: 38, etaMin: 50, verified: true, image: IMG_A },
  { id: "t5", category: "Heavy Truck", registration: "KA 01 •• ••73", driverName: "Manjunath Gowda", driverRating: 4.5, trips: 198, distanceKm: 12.6, capacityTons: 16, ratePerKm: 52, etaMin: 65, verified: true, image: IMG_B },
  { id: "t6", category: "Container Truck", registration: "MH 04 •• ••08", driverName: "Harpreet Singh", driverRating: 4.9, trips: 742, distanceKm: 15, capacityTons: 25, ratePerKm: 68, etaMin: 80, verified: true, image: IMG_C },
  { id: "t7", category: "Light Commercial Vehicle", registration: "MH 40 •• ••66", driverName: "Akash Meshram", driverRating: 4.3, trips: 96, distanceKm: 4.4, capacityTons: 3.5, ratePerKm: 26, etaMin: 30, verified: false, image: IMG_A },
];

export const BOOKINGS: Booking[] = [
  { id: "TC-24817", customer: "Parth Deshmukh", pickup: "Nagpur", destination: "Pune", truck: "Heavy Truck", driver: "Manjunath Gowda", fare: 48650, status: "In Transit", date: "2026-12-07" },
  { id: "TC-24790", customer: "Parth Deshmukh", pickup: "Mumbai", destination: "Pune", truck: "Light Commercial Vehicle", driver: "Imran Shaikh", fare: 9850, status: "Confirmed", date: "2026-12-10" },
  { id: "TC-24702", customer: "Parth Deshmukh", pickup: "Hyderabad", destination: "Bengaluru", truck: "Medium Truck", driver: "Venkat Reddy", fare: 31200, status: "Delivered", date: "2026-11-28" },
  { id: "TC-24655", customer: "Parth Deshmukh", pickup: "Pune", destination: "Nashik", truck: "Pickup Truck", driver: "Sunil Jadhav", fare: 6400, status: "Delivered", date: "2026-11-21" },
  { id: "TC-24590", customer: "Parth Deshmukh", pickup: "Nagpur", destination: "Hyderabad", truck: "Container Truck", driver: "Harpreet Singh", fare: 52300, status: "Delivered", date: "2026-11-12" },
  { id: "TC-24511", customer: "Parth Deshmukh", pickup: "Mumbai", destination: "Aurangabad", truck: "Medium Truck", driver: "Venkat Reddy", fare: 17900, status: "Cancelled", date: "2026-11-03" },
  { id: "TC-24822", customer: "Sneha Kulkarni", pickup: "Pune", destination: "Solapur", truck: "Mini Truck", driver: "Ramesh Pawar", fare: 7100, status: "Requested", date: "2026-12-08" },
  { id: "TC-24819", customer: "Rahul Verma", pickup: "Bengaluru", destination: "Hyderabad", truck: "Heavy Truck", driver: "Manjunath Gowda", fare: 44900, status: "In Transit", date: "2026-12-07" },
  { id: "TC-24808", customer: "Ananya Iyer", pickup: "Nashik", destination: "Mumbai", truck: "Light Commercial Vehicle", driver: "Akash Meshram", fare: 8300, status: "Confirmed", date: "2026-12-06" },
];

export const CUSTOMER_PAYMENTS = [
  { id: "PAY-9012", booking: "TC-24817", label: "20% advance", amount: 9730, date: "7 Dec" },
  { id: "PAY-8977", booking: "TC-24790", label: "20% advance", amount: 1970, date: "5 Dec" },
  { id: "PAY-8841", booking: "TC-24702", label: "Final 80%", amount: 24960, date: "28 Nov" },
];

export const SPENDING_TREND = [
  { month: "Jul", spend: 42000 }, { month: "Aug", spend: 58500 }, { month: "Sep", spend: 37800 },
  { month: "Oct", spend: 71200 }, { month: "Nov", spend: 102000 }, { month: "Dec", spend: 58500 },
];

export const DRIVER_REQUESTS: DriverRequest[] = [
  { id: "RQ-581", pickup: "MIDC Hingna, Nagpur", destination: "Chakan, Pune", distanceKm: 712, goods: "Industrial Machinery", weightTons: 3.2, fare: 24600, customer: "Parth Deshmukh", customerRating: 4.9 },
  { id: "RQ-577", pickup: "Butibori, Nagpur", destination: "Waluj MIDC, Aurangabad", distanceKm: 468, goods: "FMCG & Retail", weightTons: 2.5, fare: 16900, customer: "Sneha Kulkarni", customerRating: 4.6 },
  { id: "RQ-569", pickup: "Kalamna Market, Nagpur", destination: "Gachibowli, Hyderabad", distanceKm: 502, goods: "Agricultural Produce", weightTons: 3.8, fare: 18200, customer: "Rahul Verma", customerRating: 4.4 },
];

export const DRIVER_EARNINGS = [
  { day: "Mon", earnings: 3200 }, { day: "Tue", earnings: 4100 }, { day: "Wed", earnings: 2800 },
  { day: "Thu", earnings: 5200 }, { day: "Fri", earnings: 4600 }, { day: "Sat", earnings: 6100 }, { day: "Sun", earnings: 3900 },
];

export const DRIVER_KYC: { doc: string; status: KycStatus }[] = [
  { doc: "PAN", status: "Verified" },
  { doc: "Aadhaar verification", status: "Verified" },
  { doc: "Driving License", status: "Verified" },
  { doc: "Vehicle Registration Certificate", status: "Pending" },
  { doc: "Insurance", status: "Resubmission Required" },
  { doc: "Fitness Certificate", status: "Not Submitted" },
];

export const OWNER_DRIVERS = ["Ramesh Pawar", "Imran Shaikh", "Akash Meshram", "Dinesh Bhoyar", "Salim Khan"];

export const OWNER_TRUCKS: OwnerTruck[] = [
  { id: "o1", registration: "MH 31 FC 2042", category: "Heavy Truck", capacityTons: 16, driver: "Ramesh Pawar", status: "On Trip", verification: "Verified" },
  { id: "o2", registration: "MH 31 EQ 7781", category: "Light Commercial Vehicle", capacityTons: 4, driver: "Imran Shaikh", status: "Available", verification: "Verified" },
  { id: "o3", registration: "MH 40 BG 1166", category: "Medium Truck", capacityTons: 9, driver: null, status: "Available", verification: "Pending" },
  { id: "o4", registration: "MH 31 CX 5508", category: "Container Truck", capacityTons: 25, driver: "Akash Meshram", status: "On Trip", verification: "Verified" },
  { id: "o5", registration: "MH 49 AT 9013", category: "Mini Truck", capacityTons: 1.5, driver: null, status: "Maintenance", verification: "Verified" },
];

export const ADMIN_MONTHLY = [
  { month: "Jul", bookings: 1240, revenue: 18.4, customers: 620, drivers: 140 },
  { month: "Aug", bookings: 1510, revenue: 22.9, customers: 710, drivers: 162 },
  { month: "Sep", bookings: 1460, revenue: 21.7, customers: 690, drivers: 171 },
  { month: "Oct", bookings: 1890, revenue: 29.3, customers: 905, drivers: 208 },
  { month: "Nov", bookings: 2260, revenue: 35.8, customers: 1040, drivers: 236 },
  { month: "Dec", bookings: 2410, revenue: 38.6, customers: 1122, drivers: 251 },
];

export const KYC_QUEUE: KycDocument[] = [
  { id: "K-301", applicant: "Akash Meshram", role: "Driver", docType: "Driving License", submitted: "2026-12-07", status: "Pending" },
  { id: "K-298", applicant: "Dinesh Bhoyar", role: "Driver", docType: "PAN", submitted: "2026-12-06", status: "Pending" },
  { id: "K-295", applicant: "Vidarbha Roadlines", role: "Truck Owner", docType: "Vehicle Registration Certificate", submitted: "2026-12-05", status: "Pending" },
  { id: "K-290", applicant: "Salim Khan", role: "Driver", docType: "Insurance", submitted: "2026-12-04", status: "Resubmission Required" },
  { id: "K-284", applicant: "Deccan Freight Co.", role: "Truck Owner", docType: "Fitness Certificate", submitted: "2026-12-02", status: "Verified" },
  { id: "K-279", applicant: "Prakash Nair", role: "Driver", docType: "Aadhaar verification", submitted: "2026-11-30", status: "Rejected" },
];
