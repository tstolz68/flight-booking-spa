import { formatCurrency } from '../utils/pricing.js';
import { formatDate, formatTime } from '../utils/time.js';

export default function TripSummary({ search, route, flight, fare, totals }) {
  const { origin, destination } = route;
  return (
    <dl className="trip-summary">
      <div>
        <dt>Route</dt>
        <dd>
          {origin.city} ({origin.code}) to {destination.city} ({destination.code})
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
