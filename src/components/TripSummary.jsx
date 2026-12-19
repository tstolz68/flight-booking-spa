import { getAirport } from '../data/flights.js';
import { formatCurrency } from '../utils/pricing.js';
import { formatDate, formatTime } from '../utils/time.js';

export default function TripSummary({ search, flight, fare, totals }) {
  return (
    <dl className="trip-summary">
      <div>
        <dt>Route</dt>
        <dd>
          {getAirport(flight.from).city} ({flight.from}) to {getAirport(flight.to).city} ({flight.to})
        </dd>
      </div>
      <div>
        <dt>Departure</dt>
        <dd>
          {formatDate(search.date)}, {formatTime(flight.departTime)} · Flight {flight.flightNumber}
        </dd>
      </div>
      <div>
        <dt>Fare</dt>
        <dd>
          {fare.name} · {formatCurrency(fare.price)} × {search.passengers}
        </dd>
      </div>
      <div>
        <dt>Taxes and fees</dt>
        <dd>{formatCurrency(totals.taxes)}</dd>
      </div>
      <div className="trip-summary-total">
        <dt>Total</dt>
        <dd>{formatCurrency(totals.total)}</dd>
      </div>
    </dl>
  );
}
