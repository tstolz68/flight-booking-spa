export const TAX_RATE = 0.075;
export const SEGMENT_FEE = 5.6;

function roundToCents(amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

// Returns the fare subtotal, taxes and fees, and grand total for a booking.
export function calculateTotal(farePrice, passengers) {
  if (!Number.isFinite(farePrice) || farePrice < 0) {
    throw new RangeError('Fare price must be a non-negative number.');
  }
  if (!Number.isInteger(passengers) || passengers < 1) {
    throw new RangeError('Passengers must be a positive whole number.');
  }

  const subtotal = roundToCents(farePrice * passengers);
  const taxes = roundToCents(subtotal * TAX_RATE + SEGMENT_FEE * passengers);
  return {
    subtotal,
    taxes,
    total: roundToCents(subtotal + taxes),
  };
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export function formatCurrency(amount) {
  return currencyFormatter.format(amount);
}
