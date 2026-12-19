export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

const NETWORK_ERROR = "We couldn't reach the server. Check your connection and try again.";
const UNKNOWN_ERROR = 'Something went wrong. Please try again.';

// Calls the API and returns parsed JSON, or throws an ApiError with a user-friendly message.
async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(path, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new ApiError(NETWORK_ERROR, 0);
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(body?.error ?? UNKNOWN_ERROR, response.status, body?.details);
  }
  return body;
}

export function getAirports() {
  return request('/api/airports');
}

// Resolves to { origin, destination, flights }.
export function searchFlights(from, to) {
  return request(`/api/flights?${new URLSearchParams({ from, to })}`);
}

// Resolves to { confirmationCode, passengers, totals }, priced by the server.
export function createBooking({ flightId, fareId, date, passengers }) {
  return request('/api/bookings', {
    method: 'POST',
    body: JSON.stringify({ flightId, fareId, date, passengers }),
  });
}
