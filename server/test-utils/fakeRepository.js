// An in-memory stand-in for repository.js, built from the same seed data as MySQL.
// Rows are shaped like mysql2 results so the real row mapper is exercised too.
import { AIRPORTS, FARE_TYPES, buildFlightSchedule } from '../db/seedData.js';
import { toFlight } from '../flightMapper.js';

export function createFakeRepository() {
  const flights = buildFlightSchedule().map((flight, index) =>
    toFlight(
      {
        id: index + 1,
        flight_number: flight.flightNumber,
        origin: flight.origin,
        destination: flight.destination,
        depart_time: `${flight.departTime}:00`,
        duration_minutes: flight.durationMinutes,
        stops: flight.stops,
        base_fare: flight.baseFare.toFixed(2),
      },
      FARE_TYPES,
    ),
  );
  const bookings = [];

  return {
    bookings,
    listAirports: jest.fn(async () => [...AIRPORTS].sort((a, b) => a.city.localeCompare(b.city))),
    findAirports: jest.fn(async (codes) => AIRPORTS.filter((airport) => codes.includes(airport.code))),
    searchFlights: jest.fn(async (from, to) => flights.filter((flight) => flight.from === from && flight.to === to)),
    getFlight: jest.fn(async (id) => flights.find((flight) => flight.id === id) ?? null),
    createBooking: jest.fn(async (booking) => {
      if (bookings.some((existing) => existing.confirmationCode === booking.confirmationCode)) {
        throw Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' });
      }
      bookings.push(booking);
      return bookings.length;
    }),
  };
}
