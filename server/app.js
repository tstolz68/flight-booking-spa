import express from 'express';
import { generateConfirmationCode } from '../src/utils/confirmation.js';
import { calculateTotal } from '../src/utils/pricing.js';
import { todayISO } from '../src/utils/time.js';
import { MAX_PASSENGERS, hasErrors, validatePassenger } from '../src/utils/validation.js';

const AIRPORT_CODE = /^[A-Z]{3}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_CODE_ATTEMPTS = 3;

class BadRequestError extends Error {
  constructor(message, details) {
    super(message);
    this.status = 400;
    this.details = details;
  }
}

function cleanPassenger(passenger) {
  return {
    firstName: String(passenger?.firstName ?? '').trim(),
    lastName: String(passenger?.lastName ?? '').trim(),
    email: String(passenger?.email ?? '').trim(),
  };
}

// Validates a booking request. Prices come from the database, never from the client.
function parseBookingRequest(body, today) {
  const { flightId, fareId, date, passengers } = body ?? {};

  if (!Number.isInteger(flightId) || typeof fareId !== 'string') {
    throw new BadRequestError('Choose a flight and fare.');
  }
  if (typeof date !== 'string' || !ISO_DATE.test(date) || date < today) {
    throw new BadRequestError('Choose a departure date of today or later.');
  }
  if (!Array.isArray(passengers) || passengers.length < 1 || passengers.length > MAX_PASSENGERS) {
    throw new BadRequestError(`Bookings need between 1 and ${MAX_PASSENGERS} passengers.`);
  }

  const cleaned = passengers.map(cleanPassenger);
  const errors = cleaned.map((passenger, index) => validatePassenger(passenger, { requireEmail: index === 0 }));
  if (errors.some(hasErrors)) {
    throw new BadRequestError('Some passenger details are missing or invalid.', errors);
  }

  return { flightId, fareId, date, passengers: cleaned };
}

export function createApp({ repository, createConfirmationCode = generateConfirmationCode, today = todayISO }) {
  const app = express();
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/airports', async (req, res) => {
    res.json(await repository.listAirports());
  });

  app.get('/api/flights', async (req, res) => {
    const { from, to } = req.query;
    if (!AIRPORT_CODE.test(from ?? '') || !AIRPORT_CODE.test(to ?? '')) {
      throw new BadRequestError('Provide "from" and "to" as three-letter airport codes.');
    }
    if (from === to) {
      throw new BadRequestError('Arrival airport must be different from departure.');
    }

    const airports = await repository.findAirports([from, to]);
    const origin = airports.find((airport) => airport.code === from);
    const destination = airports.find((airport) => airport.code === to);
    if (!origin || !destination) {
      res.status(404).json({ error: 'We don’t fly to or from that airport.' });
      return;
    }

    res.json({ origin, destination, flights: await repository.searchFlights(from, to) });
  });

  app.post('/api/bookings', async (req, res) => {
    const booking = parseBookingRequest(req.body, today());

    const flight = await repository.getFlight(booking.flightId);
    const fare = flight?.fares.find((option) => option.id === booking.fareId);
    if (!fare) {
      res.status(404).json({ error: 'That flight or fare is no longer available.' });
      return;
    }

    const totals = calculateTotal(fare.price, booking.passengers.length);

    // Codes are random, so retry in the rare case one is already taken.
    for (let attempt = 1; attempt <= MAX_CODE_ATTEMPTS; attempt += 1) {
      const confirmationCode = createConfirmationCode();
      try {
        await repository.createBooking({
          ...booking,
          confirmationCode,
          email: booking.passengers[0].email,
          farePrice: fare.price,
          totals,
        });
        res.status(201).json({ confirmationCode, passengers: booking.passengers, totals });
        return;
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY' || attempt === MAX_CODE_ATTEMPTS) throw error;
      }
    }
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Not found.' });
  });

  // Express 5 forwards errors thrown in async handlers here.
  // eslint-disable-next-line no-unused-vars -- Express identifies error handlers by their four arguments.
  app.use((error, req, res, next) => {
    if (error instanceof BadRequestError) {
      res.status(400).json({ error: error.message, details: error.details });
      return;
    }
    // Malformed or oversized JSON bodies, reported by express.json().
    if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
      res.status(error.status).json({ error: 'The request body could not be read.' });
      return;
    }
    console.error(error);
    res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
  });

  return app;
}
