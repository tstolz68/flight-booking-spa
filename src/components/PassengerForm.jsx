import { useState } from 'react';
import { useFocusOnMount } from '../hooks/useFocusOnMount.js';
import { calculateTotal, formatCurrency } from '../utils/pricing.js';
import { hasErrors, validatePassenger } from '../utils/validation.js';
import ErrorSummary from './ErrorSummary.jsx';
import FormField from './FormField.jsx';
import RequestError from './RequestError.jsx';
import TripSummary from './TripSummary.jsx';

const emptyPassenger = () => ({ firstName: '', lastName: '', email: '' });

export default function PassengerForm({ search, route, flight, fare, onPurchase, onBack }) {
  const headingRef = useFocusOnMount();
  const [passengers, setPassengers] = useState(() =>
    Array.from({ length: search.passengers }, emptyPassenger),
  );
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState('');
  // Shown as a preview; the server recalculates the price when the booking is placed.
  const totals = calculateTotal(fare.price, search.passengers);
  const errorCount = errors.reduce((count, found) => count + Object.keys(found).length, 0);

  function handleChange(index, field, value) {
    setPassengers((current) =>
      current.map((passenger, i) => (i === index ? { ...passenger, [field]: value } : passenger)),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    // Only the primary passenger needs an email, for the booking confirmation.
    const found = passengers.map((passenger, index) =>
      validatePassenger(passenger, { requireEmail: index === 0 }),
    );
    setErrors(found);
    setRequestError('');
    if (found.some(hasErrors) || submitting) return;

    setSubmitting(true);
    try {
      // On success the app moves to the confirmation step and this form unmounts.
      await onPurchase(passengers);
    } catch (error) {
      setRequestError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="passengers-heading">
      <h2 id="passengers-heading" ref={headingRef} tabIndex={-1}>
        Who's flying?
      </h2>
      <button type="button" className="button button--link" onClick={onBack}>
        Back to flights
      </button>

      <TripSummary search={search} route={route} flight={flight} fare={fare} totals={totals} />
      <ErrorSummary count={errorCount} subject="the passenger details" />
      <RequestError message={requestError} />

      <form onSubmit={handleSubmit} noValidate>
        {passengers.map((passenger, index) => {
          const fieldErrors = errors[index] ?? {};
          const prefix = `passenger-${index + 1}`;
          return (
            <fieldset key={prefix} className="passenger-fieldset">
              <legend>Passenger {index + 1}</legend>
              <FormField id={`${prefix}-first-name`} label="First name" error={fieldErrors.firstName}>
                <input
                  type="text"
                  autoComplete={index === 0 ? 'given-name' : 'off'}
                  value={passenger.firstName}
                  onChange={(event) => handleChange(index, 'firstName', event.target.value)}
                />
              </FormField>
              <FormField id={`${prefix}-last-name`} label="Last name" error={fieldErrors.lastName}>
                <input
                  type="text"
                  autoComplete={index === 0 ? 'family-name' : 'off'}
                  value={passenger.lastName}
                  onChange={(event) => handleChange(index, 'lastName', event.target.value)}
                />
              </FormField>
              {index === 0 && (
                <FormField id={`${prefix}-email`} label="Email" error={fieldErrors.email}>
                  <input
                    type="email"
                    autoComplete="email"
                    value={passenger.email}
                    onChange={(event) => handleChange(index, 'email', event.target.value)}
                  />
                </FormField>
              )}
            </fieldset>
          );
        })}

        <button type="submit" className="button button--primary" aria-disabled={submitting}>
          {submitting ? 'Processing…' : `Purchase for ${formatCurrency(totals.total)}`}
        </button>
      </form>
    </section>
  );
}
