import { addMinutes } from '../src/utils/time.js';

// Converts a flights table row into the shape the front end uses, pricing each fare type.
export function toFlight(row, fareTypes) {
  const departTime = row.depart_time.slice(0, 5); // MySQL TIME comes back as "HH:MM:SS"
  const arrival = addMinutes(departTime, row.duration_minutes);
  const baseFare = Number(row.base_fare); // DECIMAL comes back as a string

  return {
    id: row.id,
    flightNumber: row.flight_number,
    from: row.origin,
    to: row.destination,
    departTime,
    arriveTime: arrival.time,
    arrivesNextDay: arrival.nextDay,
    durationMinutes: row.duration_minutes,
    stops: row.stops,
    fares: fareTypes.map((fareType) => ({
      id: fareType.id,
      name: fareType.name,
      perks: fareType.perks,
      price: Math.round(baseFare * fareType.multiplier),
    })),
  };
}

export function toFareType(row) {
  return {
    id: row.id,
    name: row.name,
    multiplier: Number(row.price_multiplier),
    perks: row.perks,
  };
}
