import { validatePassenger, validateSearch } from '../utils/validation.js';

const TODAY = '2026-12-18';
const validSearch = { from: 'SMF', to: 'LAS', date: '2026-12-25', passengers: 2 };

describe('validateSearch', () => {
  it('returns no errors for a valid search', () => {
    expect(validateSearch(validSearch, TODAY)).toEqual({});
  });

  it('allows a departure date of today', () => {
    expect(validateSearch({ ...validSearch, date: TODAY }, TODAY)).toEqual({});
  });

  it('requires both airports', () => {
    expect(validateSearch({ ...validSearch, from: '', to: '' }, TODAY)).toEqual({
      from: 'Select a departure airport.',
      to: 'Select an arrival airport.',
    });
  });

  it('rejects matching departure and arrival airports', () => {
    expect(validateSearch({ ...validSearch, to: 'SMF' }, TODAY)).toEqual({
      to: 'Arrival airport must be different from departure.',
    });
  });

  it('rejects a missing or past departure date', () => {
    expect(validateSearch({ ...validSearch, date: '' }, TODAY).date).toBe('Choose a departure date.');
    expect(validateSearch({ ...validSearch, date: '2026-12-17' }, TODAY).date).toBe(
      "Departure date can't be in the past.",
    );
  });

  it.each([0, 9, 1.5])('rejects %p passengers', (passengers) => {
    expect(validateSearch({ ...validSearch, passengers }, TODAY).passengers).toBe(
      'Choose between 1 and 8 passengers.',
    );
  });
});

describe('validatePassenger', () => {
  const passenger = { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' };

  it('returns no errors for a complete passenger', () => {
    expect(validatePassenger(passenger, { requireEmail: true })).toEqual({});
  });

  it('treats whitespace-only names as missing', () => {
    expect(validatePassenger({ ...passenger, firstName: '  ', lastName: '' })).toEqual({
      firstName: 'Enter a first name.',
      lastName: 'Enter a last name.',
    });
  });

  it('only checks email when it is required', () => {
    expect(validatePassenger({ ...passenger, email: '' })).toEqual({});
    expect(validatePassenger({ ...passenger, email: '' }, { requireEmail: true }).email).toBe(
      'Enter an email address for the confirmation.',
    );
  });

  it.each(['ada', 'ada@example', 'ada @example.com'])('rejects the invalid email %p', (email) => {
    expect(validatePassenger({ ...passenger, email }, { requireEmail: true }).email).toMatch(
      /valid email address/,
    );
  });
});
