import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as api from '../api/client.js';
import App, { bookingReducer, initialState } from '../App.jsx';
import { defaultSearch } from '../components/SearchForm.jsx';
import { AIRPORTS, FLIGHTS, ROUTE } from '../test-utils/fixtures.js';

jest.mock('../api/client.js');

beforeEach(() => {
  api.getAirports.mockResolvedValue(AIRPORTS);
  api.searchFlights.mockResolvedValue({ ...ROUTE, flights: FLIGHTS });
  api.createBooking.mockImplementation(async ({ passengers }) => ({
    confirmationCode: 'TEST42',
    passengers,
    totals: { subtotal: 89, taxes: 12.28, total: 101.28 },
  }));
});

afterEach(() => {
  jest.resetAllMocks();
});

async function renderApp() {
  const user = userEvent.setup();
  render(<App />);
  await screen.findByLabelText('From');
  return user;
}

async function searchSmfToLas(user) {
  await user.selectOptions(screen.getByLabelText('From'), 'SMF');
  await user.selectOptions(screen.getByLabelText('To'), 'LAS');
  await user.click(screen.getByRole('button', { name: 'Search flights' }));
  await screen.findByRole('heading', { name: 'Sacramento, CA to Las Vegas, NV' });
}

function firstFlightCard() {
  return within(screen.getByRole('list', { name: 'Available flights' })).getAllByRole('listitem')[0];
}

async function purchaseAsAda(user) {
  await user.type(screen.getByLabelText('First name'), 'Ada');
  await user.type(screen.getByLabelText('Last name'), 'Lovelace');
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  await user.click(screen.getByRole('button', { name: /Purchase for/ }));
}

describe('App booking flow', () => {
  it('shows a loading message until airports arrive', async () => {
    render(<App />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading airports…');
    expect(await screen.findByLabelText('From')).toBeInTheDocument();
  });

  it('lets the user retry when airports fail to load', async () => {
    api.getAirports.mockRejectedValueOnce(new Error('Network down'));
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the list of airports.");
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByLabelText('From')).toBeInTheDocument();
    expect(api.getAirports).toHaveBeenCalledTimes(2);
  });

  it('books a flight from search through confirmation', async () => {
    const user = await renderApp();

    await searchSmfToLas(user);
    expect(api.searchFlights).toHaveBeenCalledWith('SMF', 'LAS');

    await user.click(within(firstFlightCard()).getByRole('button', { name: /Basic/ }));
    expect(screen.getByRole('heading', { name: "Who's flying?" })).toHaveFocus();

    await purchaseAsAda(user);

    expect(await screen.findByRole('heading', { name: "You're booked!" })).toHaveFocus();
    expect(api.createBooking).toHaveBeenCalledWith({
      flightId: FLIGHTS[0].id,
      fareId: 'basic',
      date: defaultSearch().date,
      passengers: [{ firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' }],
    });
    expect(screen.getByTestId('confirmation-code')).toHaveTextContent('TEST42');
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    // The confirmation shows the server's totals, not the client-side preview.
    expect(screen.getByText('$101.28')).toBeInTheDocument();
  });

  it('stays on the search step when the search request fails', async () => {
    api.searchFlights.mockRejectedValue(new Error("We couldn't reach the server."));
    const user = await renderApp();

    await user.selectOptions(screen.getByLabelText('From'), 'SMF');
    await user.selectOptions(screen.getByLabelText('To'), 'LAS');
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't reach the server.");
    expect(screen.getByRole('heading', { name: 'Find a flight' })).toBeInTheDocument();
  });

  it('marks the current step in the progress indicator', async () => {
    const user = await renderApp();
    const progress = screen.getByRole('navigation', { name: 'Booking progress' });

    expect(within(progress).getByText('Search').closest('li')).toHaveAttribute('aria-current', 'step');

    await searchSmfToLas(user);
    expect(within(progress).getByText('Select flight').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(within(progress).getByText('Search').closest('li')).toHaveTextContent('(completed)');
  });

  it('keeps the previous search when going back', async () => {
    const user = await renderApp();

    await searchSmfToLas(user);
    await user.click(screen.getByRole('button', { name: 'Change search' }));

    expect(screen.getByLabelText('From')).toHaveValue('SMF');
    expect(screen.getByLabelText('To')).toHaveValue('LAS');
  });

  it('starts over after booking another trip without reloading airports', async () => {
    const user = await renderApp();

    await searchSmfToLas(user);
    await user.click(within(firstFlightCard()).getByRole('button', { name: /Flexible/ }));
    await purchaseAsAda(user);
    await user.click(await screen.findByRole('button', { name: 'Book another trip' }));

    expect(screen.getByRole('heading', { name: 'Find a flight' })).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toHaveValue('');
    expect(api.getAirports).toHaveBeenCalledTimes(1);
  });
});

describe('bookingReducer', () => {
  it('throws on an unknown action', () => {
    expect(() => bookingReducer(initialState, { type: 'fly' })).toThrow('Unknown action: fly');
  });
});
