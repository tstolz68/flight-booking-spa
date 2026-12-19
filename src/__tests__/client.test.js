import { ApiError, createBooking, getAirports, searchFlights } from '../api/client.js';

function jsonResponse(body, { status = 200 } = {}) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

describe('API client', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    delete global.fetch;
  });

  it('loads airports', async () => {
    fetch.mockResolvedValue(jsonResponse([{ code: 'SMF', city: 'Sacramento, CA' }]));

    await expect(getAirports()).resolves.toEqual([{ code: 'SMF', city: 'Sacramento, CA' }]);
    expect(fetch).toHaveBeenCalledWith('/api/airports', expect.any(Object));
  });

  it('sends the route as query parameters when searching', async () => {
    fetch.mockResolvedValue(jsonResponse({ flights: [] }));

    await searchFlights('SMF', 'LAS');

    expect(fetch).toHaveBeenCalledWith('/api/flights?from=SMF&to=LAS', expect.any(Object));
  });

  it('posts only the booking fields the server needs', async () => {
    fetch.mockResolvedValue(jsonResponse({ confirmationCode: 'ABC234' }, { status: 201 }));
    const passengers = [{ firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }];

    await createBooking({ flightId: 7, fareId: 'basic', date: '2099-01-01', passengers, price: 1 });

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/bookings');
    expect(options.method).toBe('POST');
    expect(options.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(options.body)).toEqual({ flightId: 7, fareId: 'basic', date: '2099-01-01', passengers });
  });

  it("throws the server's error message for failed requests", async () => {
    fetch.mockResolvedValue(jsonResponse({ error: 'That flight or fare is no longer available.' }, { status: 404 }));

    const error = await createBooking({ flightId: 1, fareId: 'x', date: '2099-01-01', passengers: [] }).catch(
      (caught) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(404);
    expect(error.message).toBe('That flight or fare is no longer available.');
  });

  it('falls back to a generic message when the error response is not JSON', async () => {
    fetch.mockResolvedValue({ ok: false, status: 502, json: async () => JSON.parse('<html>') });

    await expect(getAirports()).rejects.toThrow('Something went wrong. Please try again.');
  });

  it('reports network failures in plain language', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(getAirports()).rejects.toMatchObject({
      status: 0,
      message: "We couldn't reach the server. Check your connection and try again.",
    });
  });
});
