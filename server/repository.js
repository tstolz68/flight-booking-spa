import { toFareType, toFlight } from './flightMapper.js';

const FLIGHT_COLUMNS = 'id, flight_number, origin, destination, depart_time, duration_minutes, stops, base_fare';

// All SQL lives here, so the API routes can be tested with an in-memory stand-in.
export function createRepository(pool) {
  async function listFareTypes() {
    const [rows] = await pool.query(
      'SELECT id, name, price_multiplier, perks FROM fare_types ORDER BY sort_order',
    );
    return rows.map(toFareType);
  }

  return {
    async listAirports() {
      const [rows] = await pool.query('SELECT code, city FROM airports ORDER BY city');
      return rows;
    },

    async findAirports(codes) {
      const [rows] = await pool.query('SELECT code, city FROM airports WHERE code IN (?)', [codes]);
      return rows;
    },

    async searchFlights(from, to) {
      const [[rows], fareTypes] = await Promise.all([
        pool.execute(
          `SELECT ${FLIGHT_COLUMNS} FROM flights WHERE origin = ? AND destination = ? ORDER BY depart_time`,
          [from, to],
        ),
        listFareTypes(),
      ]);
      return rows.map((row) => toFlight(row, fareTypes));
    },

    async getFlight(id) {
      const [[rows], fareTypes] = await Promise.all([
        pool.execute(`SELECT ${FLIGHT_COLUMNS} FROM flights WHERE id = ?`, [id]),
        listFareTypes(),
      ]);
      return rows.length ? toFlight(rows[0], fareTypes) : null;
    },

    // Saves a booking and its passengers in one transaction, so a partial booking is never stored.
    async createBooking({ confirmationCode, flightId, fareId, date, email, farePrice, totals, passengers }) {
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();
        const [result] = await connection.execute(
          `INSERT INTO bookings
            (confirmation_code, flight_id, fare_type_id, travel_date, contact_email,
             fare_price, subtotal, taxes, total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [confirmationCode, flightId, fareId, date, email, farePrice, totals.subtotal, totals.taxes, totals.total],
        );
        await connection.query(
          'INSERT INTO booking_passengers (booking_id, position, first_name, last_name) VALUES ?',
          [passengers.map((passenger, index) => [result.insertId, index + 1, passenger.firstName, passenger.lastName])],
        );
        await connection.commit();
        return result.insertId;
      } catch (error) {
        await connection.rollback();
        throw error;
      } finally {
        connection.release();
      }
    },
  };
}
