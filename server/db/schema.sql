-- Flight booking schema. Run through `npm run db:reset`, which drops and recreates these tables.

CREATE TABLE airports (
  code CHAR(3) NOT NULL PRIMARY KEY,
  city VARCHAR(100) NOT NULL
);

CREATE TABLE fare_types (
  id VARCHAR(20) NOT NULL PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  price_multiplier DECIMAL(4, 2) NOT NULL,
  perks JSON NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL
);

-- A daily schedule: each row is a flight that operates every day on its route.
CREATE TABLE flights (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  flight_number VARCHAR(10) NOT NULL,
  origin CHAR(3) NOT NULL,
  destination CHAR(3) NOT NULL,
  depart_time TIME NOT NULL,
  duration_minutes SMALLINT UNSIGNED NOT NULL,
  stops TINYINT UNSIGNED NOT NULL DEFAULT 0,
  base_fare DECIMAL(8, 2) NOT NULL,
  CONSTRAINT fk_flights_origin FOREIGN KEY (origin) REFERENCES airports (code),
  CONSTRAINT fk_flights_destination FOREIGN KEY (destination) REFERENCES airports (code),
  INDEX idx_flights_route (origin, destination, depart_time)
);

CREATE TABLE bookings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  confirmation_code CHAR(6) NOT NULL,
  flight_id INT UNSIGNED NOT NULL,
  fare_type_id VARCHAR(20) NOT NULL,
  travel_date DATE NOT NULL,
  contact_email VARCHAR(255) NOT NULL,
  fare_price DECIMAL(8, 2) NOT NULL,
  subtotal DECIMAL(10, 2) NOT NULL,
  taxes DECIMAL(10, 2) NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_bookings_confirmation_code UNIQUE (confirmation_code),
  CONSTRAINT fk_bookings_flight FOREIGN KEY (flight_id) REFERENCES flights (id),
  CONSTRAINT fk_bookings_fare_type FOREIGN KEY (fare_type_id) REFERENCES fare_types (id)
);

CREATE TABLE booking_passengers (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  booking_id INT UNSIGNED NOT NULL,
  position TINYINT UNSIGNED NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  CONSTRAINT fk_passengers_booking FOREIGN KEY (booking_id) REFERENCES bookings (id) ON DELETE CASCADE,
  CONSTRAINT uq_passengers_position UNIQUE (booking_id, position)
);
