import { getAirport } from '../data/flights.js';
import { useFocusOnMount } from '../hooks/useFocusOnMount.js';
import { formatCurrency } from '../utils/pricing.js';
import { formatDate, formatDuration, formatTime } from '../utils/time.js';

export default function FlightResults({ search, flights, onSelect, onBack }) {
  const headingRef = useFocusOnMount();
  const origin = getAirport(search.from);
  const destination = getAirport(search.to);
  const passengerLabel = search.passengers === 1 ? '1 passenger' : `${search.passengers} passengers`;

  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" ref={headingRef} tabIndex={-1}>
        {origin.city} to {destination.city}
      </h2>
      <p className="muted">
        {formatDate(search.date)} · {passengerLabel} · Prices are per passenger
      </p>
      <button type="button" className="button button--link" onClick={onBack}>
        Change search
      </button>

      {flights.length === 0 ? (
        <p>No flights found for this route. Try a different search.</p>
      ) : (
        <ul className="flight-list" aria-label="Available flights">
          {flights.map((flight) => {
            const summaryId = `flight-${flight.id}-summary`;
            return (
              <li key={flight.id} className="flight-card">
                <div id={summaryId} className="flight-info">
                  <p className="flight-times">
                    {formatTime(flight.departTime)} – {formatTime(flight.arriveTime)}
                    {flight.arrivesNextDay && <span className="next-day"> (+1 day)</span>}
                  </p>
                  <p className="muted">
                    Flight {flight.flightNumber} · {formatDuration(flight.durationMinutes)} ·{' '}
                    {flight.stops === 0 ? 'Nonstop' : '1 stop'}
                  </p>
                </div>
                <div className="fare-options">
                  {flight.fares.map((fare) => (
                    <button
                      key={fare.id}
                      type="button"
                      className="fare-button"
                      aria-describedby={summaryId}
                      onClick={() => onSelect(flight, fare)}
                    >
                      <span className="fare-name">{fare.name}</span>{' '}
                      <span className="fare-price">{formatCurrency(fare.price)}</span>
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
