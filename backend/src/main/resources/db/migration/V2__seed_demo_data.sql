-- Demo seed data. Every fare below is computed with the same formula as FareService.
-- All demo accounts use the password Demo@123 ({noop} values are re-hashed with BCrypt on first startup).

insert into users (id, full_name, email, mobile, password_hash, role, city, company_name, preferred_goods, driver_truck_category, rating, completed_trips, online) values
(1, 'Platform Admin', 'admin@truckconnect.demo', '9000000001', '{noop}Demo@123', 'ADMIN', 'Nagpur', null, null, null, null, 0, false),
(2, 'Parth Deshmukh', 'customer@truckconnect.demo', '9000000002', '{noop}Demo@123', 'CUSTOMER', 'Nagpur', 'Deshmukh Agro Exports', 'Industrial Machinery', null, 4.9, 0, false),
(3, 'Sneha Kulkarni', 'sneha.kulkarni@truckconnect.demo', '9000000003', '{noop}Demo@123', 'CUSTOMER', 'Pune', 'Kulkarni Pharma Distributors', 'Pharmaceuticals', null, 4.6, 0, false),
(4, 'Rahul Verma', 'rahul.verma@truckconnect.demo', '9000000004', '{noop}Demo@123', 'CUSTOMER', 'Bengaluru', 'Verma Infra Supplies', 'Construction Material', null, 4.4, 0, false),
(5, 'Ananya Iyer', 'ananya.iyer@truckconnect.demo', '9000000005', '{noop}Demo@123', 'CUSTOMER', 'Nashik', 'Iyer Electronics', 'Electronics', null, 4.7, 0, false),
(6, 'Vidarbha Roadlines', 'owner@truckconnect.demo', '9000000006', '{noop}Demo@123', 'OWNER', 'Nagpur', 'Vidarbha Roadlines Pvt Ltd', null, null, null, 0, false),
(7, 'Deccan Freight Co.', 'deccan.freight@truckconnect.demo', '9000000007', '{noop}Demo@123', 'OWNER', 'Hyderabad', 'Deccan Freight Co.', null, null, null, 0, false),
(8, 'Ramesh Pawar', 'driver@truckconnect.demo', '9000000008', '{noop}Demo@123', 'DRIVER', 'Nagpur', null, null, 'Heavy Truck', 4.8, 412, true),
(9, 'Imran Shaikh', 'imran.shaikh@truckconnect.demo', '9000000009', '{noop}Demo@123', 'DRIVER', 'Nagpur', null, null, 'Light Commercial Vehicle', 4.9, 603, true),
(10, 'Akash Meshram', 'akash.meshram@truckconnect.demo', '9000000010', '{noop}Demo@123', 'DRIVER', 'Nagpur', null, null, 'Container Truck', 4.3, 96, true),
(11, 'Dinesh Bhoyar', 'dinesh.bhoyar@truckconnect.demo', '9000000011', '{noop}Demo@123', 'DRIVER', 'Nagpur', null, null, 'Medium Truck', 4.6, 154, false),
(12, 'Sunil Jadhav', 'sunil.jadhav@truckconnect.demo', '9000000012', '{noop}Demo@123', 'DRIVER', 'Pune', null, null, 'Pickup Truck', 4.6, 288, true),
(13, 'Salim Khan', 'salim.khan@truckconnect.demo', '9000000013', '{noop}Demo@123', 'DRIVER', 'Pune', null, null, 'Light Commercial Vehicle', 4.4, 131, false),
(14, 'Harpreet Singh', 'harpreet.singh@truckconnect.demo', '9000000014', '{noop}Demo@123', 'DRIVER', 'Mumbai', null, null, 'Container Truck', 4.9, 742, true),
(15, 'Venkat Reddy', 'venkat.reddy@truckconnect.demo', '9000000015', '{noop}Demo@123', 'DRIVER', 'Hyderabad', null, null, 'Medium Truck', 4.7, 351, true),
(16, 'Prakash Nair', 'prakash.nair@truckconnect.demo', '9000000016', '{noop}Demo@123', 'DRIVER', 'Hyderabad', null, null, 'Heavy Truck', 4.2, 77, false),
(17, 'Manjunath Gowda', 'manjunath.gowda@truckconnect.demo', '9000000017', '{noop}Demo@123', 'DRIVER', 'Bengaluru', null, null, 'Heavy Truck', 4.5, 198, false);

insert into trucks (id, registration, category, capacity_tons, rate_per_km, owner_id, driver_id, status, verification, current_lat, current_lng, image_url) values
(1, 'MH 31 FC 2042', 'Heavy Truck', 16, 52, 6, 8, 'ON_TRIP', 'VERIFIED', 21.18, 79.11, 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=800&q=70'),
(2, 'MH 31 EQ 7781', 'Light Commercial Vehicle', 4, 28, 6, 9, 'AVAILABLE', 'VERIFIED', 21.17, 79.05, 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=800&q=70'),
(3, 'MH 40 BG 1166', 'Medium Truck', 9, 38, 6, null, 'AVAILABLE', 'PENDING', 21.1, 79.12, 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=800&q=70'),
(4, 'MH 31 CX 5508', 'Container Truck', 25, 68, 6, 10, 'AVAILABLE', 'VERIFIED', 21.09, 79.14, 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=70'),
(5, 'MH 49 AT 9013', 'Mini Truck', 1.5, 18, 6, null, 'MAINTENANCE', 'VERIFIED', 21.16, 79.1, 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=800&q=70'),
(6, 'MH 31 HN 3390', 'Medium Truck', 9, 38, 6, 11, 'AVAILABLE', 'VERIFIED', 21.23, 79.1, 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=800&q=70'),
(7, 'MH 12 KT 4487', 'Pickup Truck', 2, 22, 7, 12, 'AVAILABLE', 'VERIFIED', 18.55, 73.89, 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=70'),
(8, 'MH 12 RW 6620', 'Light Commercial Vehicle', 3.5, 26, 7, 13, 'AVAILABLE', 'PENDING', 18.5, 73.9, 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=800&q=70'),
(9, 'MH 04 JK 7708', 'Container Truck', 25, 68, 7, 14, 'AVAILABLE', 'VERIFIED', 19.12, 72.9, 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=800&q=70'),
(10, 'TS 09 EA 1255', 'Medium Truck', 9, 38, 7, 15, 'AVAILABLE', 'VERIFIED', 17.42, 78.47, 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=800&q=70'),
(11, 'TS 08 UB 9031', 'Heavy Truck', 16, 52, 7, 16, 'MAINTENANCE', 'VERIFIED', 17.35, 78.52, 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=800&q=70'),
(12, 'KA 01 AM 4473', 'Heavy Truck', 16, 52, 7, 17, 'ON_TRIP', 'VERIFIED', 12.99, 77.62, 'https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=800&q=70');

insert into bookings (id, reference, customer_id, truck_id, driver_id, pickup_city, destination_city, pickup_date, goods_category, weight_tons, goods_value, notes, distance_km, base_fare, rate_per_km, distance_charge, loading_charge, toll_charge, additional_charge, total_fare, advance_amount, remaining_amount, status, created_at) values
(1, 'TC-24511', 2, 10, 15, 'Hyderabad', 'Pune', '2026-11-03', 'Construction Material', 8, 300000, null, 657, 1500, 38, 24966, 2500, 1445, 300, 30711, 6142, 24569, 'CANCELLED', '2026-10-30 10:15:00+05:30'),
(2, 'TC-24590', 2, 9, 14, 'Mumbai', 'Nagpur', '2026-11-12', 'Electronics', 18, 4200000, null, 894, 1500, 68, 60792, 2500, 1967, 300, 67059, 13412, 53647, 'DELIVERED', '2026-11-09 09:40:00+05:30'),
(3, 'TC-24655', 2, 7, 12, 'Pune', 'Nashik', '2026-11-21', 'Furniture & Household', 1.8, 220000, null, 214, 1500, 22, 4708, 800, 471, 300, 7779, 1556, 6223, 'DELIVERED', '2026-11-19 16:05:00+05:30'),
(4, 'TC-24702', 2, 10, 15, 'Hyderabad', 'Bengaluru', '2026-11-28', 'Agricultural Produce', 7, 650000, null, 651, 1500, 38, 24738, 2500, 1432, 300, 30470, 6094, 24376, 'DELIVERED', '2026-11-25 11:30:00+05:30'),
(5, 'TC-24790', 2, 2, 9, 'Nagpur', 'Aurangabad', '2026-12-10', 'FMCG & Retail', 3, 400000, null, 540, 1500, 28, 15120, 800, 1188, 300, 18908, 3782, 15126, 'CONFIRMED', '2026-12-05 12:10:00+05:30'),
(6, 'TC-24808', 5, 8, 13, 'Nashik', 'Mumbai', '2026-12-06', 'Electronics', 2.5, 1500000, null, 182, 1500, 26, 4732, 800, 400, 300, 7732, 1546, 6186, 'CONFIRMED', '2026-12-04 15:45:00+05:30'),
(7, 'TC-24817', 2, 1, 8, 'Nagpur', 'Pune', '2026-12-07', 'Industrial Machinery', 8.5, 1800000, null, 806, 1500, 52, 41912, 2500, 1773, 300, 47985, 9597, 38388, 'IN_TRANSIT', '2026-12-06 08:20:00+05:30'),
(8, 'TC-24819', 4, 12, 17, 'Bengaluru', 'Hyderabad', '2026-12-07', 'Construction Material', 14, 700000, null, 651, 1500, 52, 33852, 2500, 1432, 300, 39584, 7917, 31667, 'IN_TRANSIT', '2026-12-06 10:00:00+05:30'),
(9, 'TC-24822', 3, 8, 13, 'Pune', 'Solapur', '2026-12-08', 'Pharmaceuticals', 1.2, 900000, null, 308, 1500, 26, 8008, 800, 678, 300, 11286, 2257, 9029, 'REQUESTED', '2026-12-08 07:55:00+05:30');

insert into payments (id, booking_id, type, amount, status, provider_ref, created_at) values
(1, 2, 'ADVANCE', 13412, 'SIMULATED', 'SIM-ADV-24590', '2026-11-09 09:40:00+05:30'),
(2, 2, 'FINAL', 53647, 'SIMULATED', 'SIM-FIN-24590', '2026-11-12 18:00:00+05:30'),
(3, 3, 'ADVANCE', 1556, 'SIMULATED', 'SIM-ADV-24655', '2026-11-19 16:05:00+05:30'),
(4, 3, 'FINAL', 6223, 'SIMULATED', 'SIM-FIN-24655', '2026-11-21 18:00:00+05:30'),
(5, 4, 'ADVANCE', 6094, 'SIMULATED', 'SIM-ADV-24702', '2026-11-25 11:30:00+05:30'),
(6, 4, 'FINAL', 24376, 'SIMULATED', 'SIM-FIN-24702', '2026-11-28 18:00:00+05:30'),
(7, 5, 'ADVANCE', 3782, 'SIMULATED', 'SIM-ADV-24790', '2026-12-05 12:10:00+05:30'),
(8, 6, 'ADVANCE', 1546, 'SIMULATED', 'SIM-ADV-24808', '2026-12-04 15:45:00+05:30'),
(9, 7, 'ADVANCE', 9597, 'SIMULATED', 'SIM-ADV-24817', '2026-12-06 08:20:00+05:30'),
(10, 8, 'ADVANCE', 7917, 'SIMULATED', 'SIM-ADV-24819', '2026-12-06 10:00:00+05:30');

insert into kyc_documents (id, user_id, doc_type, status, submitted_on, reviewed_by, reviewed_at) values
(101, 8, 'PAN', 'VERIFIED', '2026-11-02', 1, '2026-11-02 17:00:00+05:30'),
(102, 8, 'Aadhaar verification', 'VERIFIED', '2026-11-02', 1, '2026-11-02 17:00:00+05:30'),
(103, 8, 'Driving License', 'VERIFIED', '2026-11-02', 1, '2026-11-02 17:00:00+05:30'),
(104, 8, 'Vehicle Registration Certificate', 'PENDING', '2026-12-05', null, null),
(105, 8, 'Insurance', 'RESUBMISSION_REQUIRED', '2026-11-20', 1, '2026-11-20 17:00:00+05:30'),
(106, 8, 'Fitness Certificate', 'NOT_SUBMITTED', null, null, null),
(279, 16, 'Aadhaar verification', 'REJECTED', '2026-11-30', 1, '2026-11-30 17:00:00+05:30'),
(284, 7, 'Fitness Certificate', 'VERIFIED', '2026-12-02', 1, '2026-12-02 17:00:00+05:30'),
(290, 13, 'Insurance', 'RESUBMISSION_REQUIRED', '2026-12-04', 1, '2026-12-04 17:00:00+05:30'),
(295, 6, 'Vehicle Registration Certificate', 'PENDING', '2026-12-05', null, null),
(298, 11, 'PAN', 'PENDING', '2026-12-06', null, null),
(301, 10, 'Driving License', 'PENDING', '2026-12-07', null, null);

select setval(pg_get_serial_sequence('users', 'id'), (select max(id) from users));
select setval(pg_get_serial_sequence('trucks', 'id'), (select max(id) from trucks));
select setval(pg_get_serial_sequence('bookings', 'id'), (select max(id) from bookings));
select setval(pg_get_serial_sequence('payments', 'id'), (select max(id) from payments));
select setval(pg_get_serial_sequence('kyc_documents', 'id'), (select max(id) from kyc_documents));
