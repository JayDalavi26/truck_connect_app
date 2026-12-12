-- TruckConnect core schema. Money is stored in whole rupees (bigint).

create table users (
  id                    bigserial primary key,
  full_name             varchar(120) not null,
  email                 varchar(160) not null unique,
  mobile                varchar(10)  not null unique,
  password_hash         varchar(100) not null,
  role                  varchar(20)  not null check (role in ('CUSTOMER', 'DRIVER', 'OWNER', 'ADMIN')),
  city                  varchar(60),
  company_name          varchar(120),
  preferred_goods       varchar(60),
  driver_truck_category varchar(40),
  rating                numeric(2, 1),
  completed_trips       integer      not null default 0,
  online                boolean      not null default false,
  created_at            timestamptz  not null default now()
);

create table trucks (
  id            bigserial primary key,
  registration  varchar(16)  not null unique,
  category      varchar(40)  not null check (category in ('Mini Truck', 'Pickup Truck', 'Light Commercial Vehicle',
                                                          'Medium Truck', 'Heavy Truck', 'Container Truck')),
  capacity_tons numeric(5, 2) not null check (capacity_tons > 0),
  rate_per_km   integer      not null check (rate_per_km > 0),
  owner_id      bigint       not null references users (id),
  driver_id     bigint       unique references users (id),
  status        varchar(20)  not null check (status in ('AVAILABLE', 'ON_TRIP', 'MAINTENANCE')),
  verification  varchar(30)  not null check (verification in ('NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED', 'RESUBMISSION_REQUIRED')),
  current_lat   double precision not null,
  current_lng   double precision not null,
  image_url     varchar(300)
);
create index ix_trucks_owner on trucks (owner_id);

create sequence booking_ref_seq start with 24900;

create table bookings (
  id                bigserial primary key,
  reference         varchar(20)  not null unique,
  customer_id       bigint       not null references users (id),
  truck_id          bigint       not null references trucks (id),
  driver_id         bigint       not null references users (id),
  pickup_city       varchar(60)  not null,
  destination_city  varchar(60)  not null,
  pickup_date       date         not null,
  goods_category    varchar(60)  not null,
  weight_tons       numeric(5, 2) not null check (weight_tons > 0),
  goods_value       bigint       not null check (goods_value >= 1000),
  notes             varchar(300),
  distance_km       integer      not null,
  base_fare         bigint       not null,
  rate_per_km       integer      not null,
  distance_charge   bigint       not null,
  loading_charge    bigint       not null,
  toll_charge       bigint       not null,
  additional_charge bigint       not null,
  total_fare        bigint       not null,
  advance_amount    bigint       not null,
  remaining_amount  bigint       not null,
  status            varchar(20)  not null check (status in ('REQUESTED', 'CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED')),
  created_at        timestamptz  not null default now()
);
create index ix_bookings_customer on bookings (customer_id);
create index ix_bookings_driver on bookings (driver_id);

create table payments (
  id           bigserial primary key,
  booking_id   bigint      not null references bookings (id),
  type         varchar(10) not null check (type in ('ADVANCE', 'FINAL')),
  amount       bigint      not null check (amount > 0),
  status       varchar(20) not null default 'SIMULATED',
  provider_ref varchar(40) not null,
  created_at   timestamptz not null default now()
);
create index ix_payments_booking on payments (booking_id);

create table kyc_documents (
  id           bigserial primary key,
  user_id      bigint      not null references users (id),
  doc_type     varchar(60) not null,
  status       varchar(30) not null check (status in ('NOT_SUBMITTED', 'PENDING', 'VERIFIED', 'REJECTED', 'RESUBMISSION_REQUIRED')),
  submitted_on date,
  reviewed_by  bigint      references users (id),
  reviewed_at  timestamptz,
  remarks      varchar(300),
  unique (user_id, doc_type)
);
