import { todayISO } from './time.js';

export const MAX_PASSENGERS = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Each validator returns an object of field name -> message. An empty object means valid.

export function validateSearch({ from, to, date, passengers }, today = todayISO()) {
  const errors = {};

  if (!from) errors.from = 'Select a departure airport.';
  if (!to) {
    errors.to = 'Select an arrival airport.';
  } else if (to === from) {
    errors.to = 'Arrival airport must be different from departure.';
  }

  if (!date) {
    errors.date = 'Choose a departure date.';
  } else if (date < today) {
    errors.date = "Departure date can't be in the past.";
  }

  if (!Number.isInteger(passengers) || passengers < 1 || passengers > MAX_PASSENGERS) {
    errors.passengers = `Choose between 1 and ${MAX_PASSENGERS} passengers.`;
  }

  return errors;
}

export function validatePassenger({ firstName, lastName, email }, { requireEmail = false } = {}) {
  const errors = {};

  if (!firstName.trim()) errors.firstName = 'Enter a first name.';
  if (!lastName.trim()) errors.lastName = 'Enter a last name.';

  if (requireEmail) {
    if (!email.trim()) {
      errors.email = 'Enter an email address for the confirmation.';
    } else if (!EMAIL_PATTERN.test(email.trim())) {
      errors.email = 'Enter a valid email address, like name@example.com.';
    }
  }

  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
