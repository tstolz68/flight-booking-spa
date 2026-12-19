/**
 * @jest-environment node
 */
import { AIRPORTS, FARE_TYPES, buildFlightSchedule } from '../db/seedData.js';
import { toFareType, toFlight } from '../flightMapper.js';

describe('buildFlightSchedule', () => {
  const schedule = buildFlightSchedule();

  it('creates five daily flights for every pair of airports', () => {
    const routes = AIRPORTS.length * (AIRPORTS.length - 1);
    expect(schedule).toHaveLength(routes * 5);
    expect(schedule.some((flight) => flight.origin === flight.destination)).toBe(false);
  });

  it('builds the same schedule every time', () => {
    expect(buildFlightSchedule()).toEqual(schedule);
  });

  it('adds layover time to connecting flights', () => {
    const route = schedule.filter((flight) => flight.origin === 'SMF' && flight.destination === 'LAS');
    const nonstop = route.find((flight) => flight.stops === 0);
    const connecting = route.find((flight) => flight.stops === 1);
    expect(connecting.durationMinutes).toBe(nonstop.durationMinutes + 75);
  });
});

describe('toFlight', () => {
  const row = {
    id: 42,
    flight_number: '1203',
    origin: 'SMF',
    destination: 'LAS',
    depart_time: '23:30:00',
    duration_minutes: 85,
    stops: 0,
    base_fare: '100.00',
  };

  it('converts a MySQL row into the API flight shape', () => {
    expect(toFlight(row, FARE_TYPES)).toEqual({
      id: 42,
      flightNumber: '1203',
      from: 'SMF',
      to: 'LAS',
      departTime: '23:30',
      arriveTime: '00:55',
      arrivesNextDay: true,
      durationMinutes: 85,
      stops: 0,
      fares: [
        { id: 'basic', name: 'Basic', perks: FARE_TYPES[0].perks, price: 100 },
        { id: 'standard', name: 'Standard', perks: FARE_TYPES[1].perks, price: 135 },
        { id: 'flexible', name: 'Flexible', perks: FARE_TYPES[2].perks, price: 180 },
      ],
    });
  });

  it('converts a fare type row, parsing the DECIMAL multiplier', () => {
    expect(toFareType({ id: 'basic', name: 'Basic', price_multiplier: '1.35', perks: ['Bag'] })).toEqual({
      id: 'basic',
      name: 'Basic',
      multiplier: 1.35,
      perks: ['Bag'],
    });
  });
});
