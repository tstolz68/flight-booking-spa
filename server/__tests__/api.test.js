/**
 * @jest-environment node
 */
import request from 'supertest';
import { createApp } from '../app.js';
import { createFakeRepository } from '../test-utils/fakeRepository.js';

const TODAY = '2026-12-19';

function setup({ codes = ['ABC234'] } = {}) {
  const repository = createFakeRepository();
  const queue = [...codes];
  const app = createApp({
    repository,
    today: () => TODAY,
    createConfirmationCode: () => queue.shift() ?? 'ZZZ999',
  });
  return { app, repository };
}

async function firstSmfToLasFlight(app) {
  const response = await request(app).get('/api/flights?from=SMF&to=LAS');
  return response.body.flights[0];
}

function bookingRequest(overrides = {}) {
  return {
    fareId: 'standard',
    date: '2026-12-24',
    passengers: [
      { firstName: ' Ada ', lastName: 'Lovelace', email: 'ada@example.com' },
      { firstName: 'Grace', lastName: 'Hopper' },
    ],
    ...overrides,
  };
}

describe('GET /api/health', () => {
  it('reports that the API is up', async () => {
    const { app } = setup();
    await request(app).get('/api/health').expect(200, { status: 'ok' });
  });
});

describe('GET /api/airports', () => {
  it('returns airports sorted by city', async () => {
    const { app } = setup();

    const response = await request(app).get('/api/airports').expect(200);

    expect(response.body).toHaveLength(10);
    expect(response.body[0]).toEqual({ code: 'MDW', city: 'Chicago (Midway), IL' });
  });
});

describe('GET /api/flights', () => {
  it('returns the route and its flights with priced fares', async () => {
    const { app } = setup();

    const response = await request(app).get('/api/flights?from=SMF&to=LAS').expect(200);

    expect(response.body.origin).toEqual({ code: 'SMF', city: 'Sacramento, CA' });
    expect(response.body.destination).toEqual({ code: 'LAS', city: 'Las Vegas, NV' });
    expect(response.body.flights).toHaveLength(5);
    expect(response.body.flights[0]).toMatchObject({
      from: 'SMF',
      to: 'LAS',
      departTime: '06:15',
      fares: [
        expect.objectContaining({ id: 'basic', price: expect.any(Number) }),
        expect.objectContaining({ id: 'standard' }),
        expect.objectContaining({ id: 'flexible' }),
      ],
    });
  });

  it.each([
    ['a missing airport', '/api/flights?from=SMF'],
    ['a lowercase code', '/api/flights?from=smf&to=LAS'],
    ['repeated parameters', '/api/flights?from=SMF&from=OAK&to=LAS'],
  ])('rejects %s', async (_, url) => {
    const { app } = setup();
    const response = await request(app).get(url).expect(400);
    expect(response.body.error).toBe('Provide "from" and "to" as three-letter airport codes.');
  });

  it('rejects matching airports', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/flights?from=SMF&to=SMF').expect(400);
    expect(response.body.error).toBe('Arrival airport must be different from departure.');
  });

  it('returns 404 for an airport that is not served', async () => {
    const { app, repository } = setup();
    await request(app).get('/api/flights?from=SMF&to=JFK').expect(404);
    expect(repository.searchFlights).not.toHaveBeenCalled();
  });
});

describe('POST /api/bookings', () => {
  it('creates a booking priced by the server', async () => {
    const { app, repository } = setup();
    const flight = await firstSmfToLasFlight(app);
    const farePrice = flight.fares.find((fare) => fare.id === 'standard').price;

    // A client-supplied price is ignored.
    const response = await request(app)
      .post('/api/bookings')
      .send(bookingRequest({ flightId: flight.id, price: 1 }))
      .expect(201);

    const subtotal = farePrice * 2;
    expect(response.body).toEqual({
      confirmationCode: 'ABC234',
      passengers: [
        { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' },
        { firstName: 'Grace', lastName: 'Hopper', email: '' },
      ],
      totals: {
        subtotal,
        taxes: Math.round((subtotal * 0.075 + 11.2) * 100) / 100,
        total: expect.any(Number),
      },
    });
    expect(repository.createBooking).toHaveBeenCalledWith(
      expect.objectContaining({
        confirmationCode: 'ABC234',
        flightId: flight.id,
        fareId: 'standard',
        date: '2026-12-24',
        email: 'ada@example.com',
        farePrice,
      }),
    );
  });

  it('tries a new confirmation code when one is already taken', async () => {
    const { app, repository } = setup({ codes: ['AAAAAA', 'AAAAAA', 'BBBBBB'] });
    const flight = await firstSmfToLasFlight(app);

    await request(app).post('/api/bookings').send(bookingRequest({ flightId: flight.id })).expect(201);
    const response = await request(app)
      .post('/api/bookings')
      .send(bookingRequest({ flightId: flight.id }))
      .expect(201);

    expect(response.body.confirmationCode).toBe('BBBBBB');
    expect(repository.bookings).toHaveLength(2);
  });

  it('accepts a booking for today', async () => {
    const { app } = setup();
    const flight = await firstSmfToLasFlight(app);
    await request(app).post('/api/bookings').send(bookingRequest({ flightId: flight.id, date: TODAY })).expect(201);
  });

  it.each([
    ['a missing flight', { flightId: undefined }, 'Choose a flight and fare.'],
    ['a flight ID sent as text', { flightId: '1' }, 'Choose a flight and fare.'],
    ['a past date', { date: '2026-12-18' }, 'Choose a departure date of today or later.'],
    ['a badly formatted date', { date: '12/24/2026' }, 'Choose a departure date of today or later.'],
    ['no passengers', { passengers: [] }, 'Bookings need between 1 and 8 passengers.'],
    ['too many passengers', { passengers: Array(9).fill({ firstName: 'A', lastName: 'B', email: 'a@b.co' }) }, 'Bookings need between 1 and 8 passengers.'],
  ])('rejects %s', async (_, overrides, message) => {
    const { app, repository } = setup();
    const response = await request(app)
      .post('/api/bookings')
      .send(bookingRequest({ flightId: 1, ...overrides }))
      .expect(400);

    expect(response.body.error).toBe(message);
    expect(repository.createBooking).not.toHaveBeenCalled();
  });

  it('returns field-level details for invalid passengers', async () => {
    const { app } = setup();
    const response = await request(app)
      .post('/api/bookings')
      .send(bookingRequest({ flightId: 1, passengers: [{ firstName: 'Ada', lastName: '', email: 'nope' }] }))
      .expect(400);

    expect(response.body.details).toEqual([
      { lastName: 'Enter a last name.', email: 'Enter a valid email address, like name@example.com.' },
    ]);
  });

  it.each([
    ['flight', { flightId: 999999 }],
    ['fare', { flightId: 1, fareId: 'first-class' }],
  ])('returns 404 for an unknown %s', async (_, overrides) => {
    const { app } = setup();
    const response = await request(app).post('/api/bookings').send(bookingRequest(overrides)).expect(404);
    expect(response.body.error).toBe('That flight or fare is no longer available.');
  });

  it('rejects malformed JSON', async () => {
    const { app } = setup();
    const response = await request(app)
      .post('/api/bookings')
      .set('Content-Type', 'application/json')
      .send('{"flightId": ')
      .expect(400);
    expect(response.body.error).toBe('The request body could not be read.');
  });
});

describe('error handling', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    console.error.mockRestore();
  });

  it('hides database errors behind a generic 500', async () => {
    const { app, repository } = setup();
    repository.listAirports.mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:3306'));

    const response = await request(app).get('/api/airports').expect(500);

    expect(response.body).toEqual({ error: 'Something went wrong on our end. Please try again.' });
    expect(console.error).toHaveBeenCalled();
  });

  it('gives up after repeated confirmation code collisions', async () => {
    const { app } = setup({ codes: ['AAAAAA', 'AAAAAA', 'AAAAAA', 'AAAAAA'] });
    const flight = await firstSmfToLasFlight(app);

    await request(app).post('/api/bookings').send(bookingRequest({ flightId: flight.id })).expect(201);
    await request(app).post('/api/bookings').send(bookingRequest({ flightId: flight.id })).expect(500);
  });

  it('returns JSON 404s for unknown API routes', async () => {
    const { app } = setup();
    await request(app).get('/api/nope').expect(404, { error: 'Not found.' });
  });
});
