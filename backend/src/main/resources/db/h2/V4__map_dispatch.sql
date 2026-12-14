alter table bookings alter column pickup_city type varchar(300);
alter table bookings alter column destination_city type varchar(300);
alter table bookings add column broadcast boolean not null default false;
alter table bookings add column quoted_truck_id bigint references trucks(id);
update bookings set quoted_truck_id=truck_id;
alter table bookings alter column truck_id drop not null;
alter table bookings alter column driver_id drop not null;
alter table bookings add column requested_category varchar(60);
alter table bookings add column pickup_lat double precision;
alter table bookings add column pickup_lng double precision;
alter table bookings add column destination_lat double precision;
alter table bookings add column destination_lng double precision;
alter table bookings add column pickup_code varchar(6);
alter table bookings add column pickup_verified_at timestamp with time zone;
alter table bookings add column pickup_code_failures integer not null default 0;
alter table bookings add column pickup_code_locked_until timestamp with time zone;
alter table trucks add column location_updated_at timestamp with time zone;
create table booking_declines (
  booking_id bigint not null references bookings(id),
  driver_id bigint not null references users(id),
  primary key (booking_id, driver_id)
);
create index ix_bookings_dispatch on bookings (broadcast, status);
