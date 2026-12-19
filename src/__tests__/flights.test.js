import { FARE_TYPES, searchFlights } from '../data/flights.js';
import { CODE_LENGTH, generateConfirmationCode } from '../utils/confirmation.js';

describe('searchFlights', () => {
  it('returns five flights for a valid route', () => {
    const flights = searchFlights('SMF', 'LAS');
    expect(flights).toHaveLength(5);
    expect(flights.every((flight) => flight.from === 'SMF' && flight.to === 'LAS')).toBe(true);
  });

  it('returns the same results for the same route every time', () => {
    expect(searchFlights('OAK', 'DEN')).toEqual(searchFlights('OAK', 'DEN'));
  });

  it('lists flights in departure order', () => {
    const times = searchFlights('SMF', 'LAS').map((flight) => flight.departTime);
    expect(times).toEqual([...times].sort());
  });

  it('offers every fare type, priced from lowest to highest', () => {
    for (const flight of searchFlights('LAX', 'PHX')) {
      expect(flight.fares.map((fare) => fare.id)).toEqual(FARE_TYPES.map((fare) => fare.id));
      const prices = flight.fares.map((fare) => fare.price);
      expect(prices).toEqual([...prices].sort((a, b) => a - b));
    }
  });

  it('adds layover time to connecting flights', () => {
    const flights = searchFlights('SMF', 'LAS');
    const nonstop = flights.find((flight) => flight.stops === 0);
    const connecting = flights.find((flight) => flight.stops === 1);
    expect(connecting.durationMinutes).toBe(nonstop.durationMinutes + 75);
  });

  it.each([
    ['SMF', 'SMF'],
    ['SMF', 'XXX'],
    ['', 'LAS'],
  ])('returns no flights for %p to %p', (from, to) => {
    expect(searchFlights(from, to)).toEqual([]);
  });
});

describe('generateConfirmationCode', () => {
  it('creates a six-character code without look-alike characters', () => {
    const code = generateConfirmationCode();
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
  });

  it('uses the random source it is given', () => {
    expect(generateConfirmationCode(() => 0)).toBe('AAAAAA');
  });
});
