/**
 * @jest-environment node
 */
// Runs against a real MySQL database. Skipped unless DB_PASSWORD is set.
// Usage: npm run db:reset && npm run test:db
import { createPool } from '../db/pool.js';
import { createRepository } from '../repository.js';

const describeWithDatabase = process.env.DB_PASSWORD ? describe : describe.skip;

describeWithDatabase('MySQL repository', () => {
  let pool;
  let repository;

  beforeAll(() => {
    pool = createPool();
    repository = createRepository(pool);
  });

  afterAll(async () => {
    await pool?.end();
  });

  it('lists the seeded airports sorted by city', async () => {
    const airports = await repository.listAirports();
    expect(airports).toHaveLength(10);
    expect(airports[0]).toEqual({ code: 'MDW', city: 'Chicago (Midway), IL' });
  });

  it('finds flights for a route in departure order, with priced fares', async () => {
    const flights = await repository.searchFlights('SMF', 'LAS');

    expect(flights.map((flight) => flight.departTime)).toEqual(['06:15', '09:40', '13:05', '17:30', '20:55']);
    expect(flights[0].fares.map((fare) => fare.id)).toEqual(['basic', 'standard', 'flexible']);
    expect(flights[0].fares[0].price).toEqual(expect.any(Number));
  });

  it('returns null for a flight that does not exist', async () => {
    await expect(repository.getFlight(999999)).resolves.toBeNull();
  });

  describe('createBooking', () => {
    const code = `T${String(Date.now()).slice(-5)}`;
    let flight;

    beforeAll(async () => {
      [flight] = await repository.searchFlights('OAK', 'DEN');
    });

    afterAll(async () => {
      // Passengers are removed by ON DELETE CASCADE.
      await pool.execute('DELETE FROM bookings WHERE confirmation_code = ?', [code]);
    });

    function booking(overrides = {}) {
      return {
        confirmationCode: code,
        flightId: flight.id,
        fareId: 'basic',
        date: '2099-06-01',
        email: 'ada@example.com',
        farePrice: flight.fares[0].price,
        totals: { subtotal: 100, taxes: 13.1, total: 113.1 },
        passengers: [
          { firstName: 'Ada', lastName: 'Lovelace' },
          { firstName: 'Grace', lastName: 'Hopper' },
        ],
        ...overrides,
      };
    }

    it('saves the booking and its passengers', async () => {
      const id = await repository.createBooking(booking());

      const [[saved]] = await pool.execute('SELECT travel_date, total FROM bookings WHERE id = ?', [id]);
      expect(saved).toEqual({ travel_date: '2099-06-01', total: '113.10' });

      const [passengers] = await pool.execute(
        'SELECT position, first_name, last_name FROM booking_passengers WHERE booking_id = ? ORDER BY position',
        [id],
      );
      expect(passengers).toEqual([
        { position: 1, first_name: 'Ada', last_name: 'Lovelace' },
        { position: 2, first_name: 'Grace', last_name: 'Hopper' },
      ]);
    });

    it('rejects a duplicate confirmation code', async () => {
      await expect(repository.createBooking(booking())).rejects.toMatchObject({ code: 'ER_DUP_ENTRY' });
    });

    it('rolls back the booking if a passenger cannot be saved', async () => {
      const rollbackCode = `R${String(Date.now()).slice(-5)}`;
      const tooLong = 'x'.repeat(101); // first_name is VARCHAR(100)

      await expect(
        repository.createBooking(
          booking({ confirmationCode: rollbackCode, passengers: [{ firstName: tooLong, lastName: 'Lovelace' }] }),
        ),
      ).rejects.toThrow();

      const [rows] = await pool.execute('SELECT id FROM bookings WHERE confirmation_code = ?', [rollbackCode]);
      expect(rows).toHaveLength(0);
    });
  });
});
