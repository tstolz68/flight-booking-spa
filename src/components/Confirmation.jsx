import { useFocusOnMount } from '../hooks/useFocusOnMount.js';
import TripSummary from './TripSummary.jsx';

export default function Confirmation({ search, route, flight, fare, booking, onReset }) {
  const headingRef = useFocusOnMount();
  const [primary] = booking.passengers;

  return (
    <section aria-labelledby="confirmation-heading">
      <h2 id="confirmation-heading" ref={headingRef} tabIndex={-1}>
        You're booked!
      </h2>
      <p className="confirmation-code-line">
        Confirmation number:{' '}
        <strong className="confirmation-code" data-testid="confirmation-code">
          {booking.confirmationCode}
        </strong>
      </p>
      <p>
        We sent your itinerary to <strong>{primary.email}</strong>.
      </p>

      <TripSummary search={search} route={route} flight={flight} fare={fare} totals={booking.totals} />

      <h3>Passengers</h3>
      <ul className="passenger-list">
        {booking.passengers.map((passenger, index) => (
          <li key={index}>
            {passenger.firstName} {passenger.lastName}
          </li>
        ))}
      </ul>

      <button type="button" className="button button--primary" onClick={onReset}>
        Book another trip
      </button>
    </section>
  );
}
