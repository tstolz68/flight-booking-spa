import { addMinutes } from '../utils/time.js';

export const AIRPORTS = [
  { code: 'SMF', city: 'Sacramento, CA' },
  { code: 'OAK', city: 'Oakland, CA' },
  { code: 'LAX', city: 'Los Angeles, CA' },
  { code: 'SAN', city: 'San Diego, CA' },
  { code: 'LAS', city: 'Las Vegas, NV' },
  { code: 'PHX', city: 'Phoenix, AZ' },
  { code: 'DEN', city: 'Denver, CO' },
  { code: 'DAL', city: 'Dallas (Love Field), TX' },
  { code: 'HOU', city: 'Houston (Hobby), TX' },
  { code: 'MDW', city: 'Chicago (Midway), IL' },
];

export const FARE_TYPES = [
  { id: 'basic', name: 'Basic', multiplier: 1, perks: ['1 personal item', 'Seat assigned at check-in'] },
  { id: 'standard', name: 'Standard', multiplier: 1.35, perks: ['1 carry-on bag', 'Free same-day change'] },
  { id: 'flexible', name: 'Flexible', multiplier: 1.8, perks: ['2 checked bags', 'Fully refundable'] },
];

const DEPARTURE_TIMES = ['06:15', '09:40', '13:05', '17:30', '20:55'];
const LAYOVER_MINUTES = 75;

export function getAirport(code) {
  return AIRPORTS.find((airport) => airport.code === code);
}

// A simple string hash so each route gets stable, repeatable mock data.
function hashRoute(from, to) {
  let hash = 0;
  for (const char of `${from}-${to}`) {
    hash = (hash * 31 + char.charCodeAt(0)) % 100000;
  }
  return hash;
}

// Mock flight search. Results are deterministic per route, which keeps tests reliable.
export function searchFlights(from, to) {
  if (!getAirport(from) || !getAirport(to) || from === to) return [];

  const seed = hashRoute(from, to);
  const nonstopMinutes = 55 + (seed % 200);

  return DEPARTURE_TIMES.map((departTime, index) => {
    const stops = index === 2 ? 1 : 0;
    const durationMinutes = nonstopMinutes + stops * LAYOVER_MINUTES;
    const baseFare = 59 + (seed % 90) + ((index * 37) % 60);
    const arrival = addMinutes(departTime, durationMinutes);

    return {
      id: `${from}-${to}-${index}`,
      flightNumber: String(1000 + ((seed + index * 211) % 8000)),
      from,
      to,
      departTime,
      arriveTime: arrival.time,
      arrivesNextDay: arrival.nextDay,
      durationMinutes,
      stops,
      fares: FARE_TYPES.map((fare) => ({
        id: fare.id,
        name: fare.name,
        perks: fare.perks,
        price: Math.round(baseFare * fare.multiplier),
      })),
    };
  });
}
