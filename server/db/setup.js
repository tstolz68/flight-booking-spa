// Creates the database if needed, then drops, recreates, and seeds all tables.
// Usage: npm run db:reset  (deletes any existing bookings)
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { dbConfig } from './pool.js';
import { AIRPORTS, FARE_TYPES, buildFlightSchedule } from './seedData.js';

const TABLES = ['booking_passengers', 'bookings', 'flights', 'fare_types', 'airports'];

async function main() {
  const { database, ...serverConfig } = dbConfig();
  const connection = await mysql.createConnection({ ...serverConfig, multipleStatements: true });

  try {
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${mysql.escapeId(database)}`);
    await connection.changeUser({ database });

    await connection.query(`DROP TABLE IF EXISTS ${TABLES.join(', ')}`);
    await connection.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));

    await connection.query('INSERT INTO airports (code, city) VALUES ?', [
      AIRPORTS.map(({ code, city }) => [code, city]),
    ]);
    await connection.query(
      'INSERT INTO fare_types (id, name, price_multiplier, perks, sort_order) VALUES ?',
      [FARE_TYPES.map((fare, index) => [fare.id, fare.name, fare.multiplier, JSON.stringify(fare.perks), index])],
    );

    const flights = buildFlightSchedule();
    await connection.query(
      `INSERT INTO flights
        (flight_number, origin, destination, depart_time, duration_minutes, stops, base_fare)
       VALUES ?`,
      [
        flights.map((flight) => [
          flight.flightNumber,
          flight.origin,
          flight.destination,
          flight.departTime,
          flight.durationMinutes,
          flight.stops,
          flight.baseFare,
        ]),
      ],
    );

    console.log(
      `Database "${database}" ready: ${AIRPORTS.length} airports, ${FARE_TYPES.length} fare types, ${flights.length} flights.`,
    );
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(`Database setup failed: ${error.message}`);
  process.exitCode = 1;
});
