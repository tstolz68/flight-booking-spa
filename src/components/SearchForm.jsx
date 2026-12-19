import { useState } from 'react';
import { addDaysISO, todayISO } from '../utils/time.js';
import { MAX_PASSENGERS, hasErrors, validateSearch } from '../utils/validation.js';
import ErrorSummary from './ErrorSummary.jsx';
import FormField from './FormField.jsx';
import RequestError from './RequestError.jsx';

export function defaultSearch() {
  return { from: '', to: '', date: addDaysISO(todayISO(), 7), passengers: 1 };
}

export default function SearchForm({ airports, initialValues, onSearch }) {
  const [values, setValues] = useState(initialValues ?? defaultSearch());
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [requestError, setRequestError] = useState('');

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({
      ...current,
      [name]: name === 'passengers' ? Number(value) : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const found = validateSearch(values);
    setErrors(found);
    setRequestError('');
    if (hasErrors(found) || submitting) return;

    setSubmitting(true);
    try {
      // On success the app moves to the results step and this form unmounts.
      await onSearch(values);
    } catch (error) {
      setRequestError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <section aria-labelledby="search-heading">
      <h2 id="search-heading">Find a flight</h2>
      <ErrorSummary count={Object.keys(errors).length} subject="your search" />
      <RequestError message={requestError} />

      <form className="search-form" onSubmit={handleSubmit} noValidate>
        <FormField id="from" label="From" error={errors.from}>
          <select name="from" value={values.from} onChange={handleChange}>
            <option value="">Select departure airport</option>
            {airports.map((airport) => (
              <option key={airport.code} value={airport.code}>
                {airport.city} ({airport.code})
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="to" label="To" error={errors.to}>
          <select name="to" value={values.to} onChange={handleChange}>
            <option value="">Select arrival airport</option>
            {airports.map((airport) => (
              <option key={airport.code} value={airport.code}>
                {airport.city} ({airport.code})
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="date" label="Departure date" error={errors.date}>
          <input type="date" name="date" min={todayISO()} value={values.date} onChange={handleChange} />
        </FormField>

        <FormField id="passengers" label="Passengers" error={errors.passengers}>
          <select name="passengers" value={values.passengers} onChange={handleChange}>
            {Array.from({ length: MAX_PASSENGERS }, (_, index) => index + 1).map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
        </FormField>

        <button type="submit" className="button button--primary" aria-disabled={submitting}>
          {submitting ? 'Searching…' : 'Search flights'}
        </button>
      </form>
    </section>
  );
}
