import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App, { bookingReducer, initialState } from '../App.jsx';

async function searchSmfToLas(user) {
  await user.selectOptions(screen.getByLabelText('From'), 'SMF');
  await user.selectOptions(screen.getByLabelText('To'), 'LAS');
  await user.click(screen.getByRole('button', { name: 'Search flights' }));
}

function firstFlightCard() {
  return within(screen.getByRole('list', { name: 'Available flights' })).getAllByRole('listitem')[0];
}

describe('App booking flow', () => {
  it('books a flight from search through confirmation', async () => {
    const user = userEvent.setup();
    render(<App createConfirmationCode={() => 'TEST42'} />);

    await searchSmfToLas(user);
    expect(screen.getByRole('heading', { name: 'Sacramento, CA to Las Vegas, NV' })).toBeInTheDocument();

    await user.click(within(firstFlightCard()).getByRole('button', { name: /Basic/ }));
    expect(screen.getByRole('heading', { name: "Who's flying?" })).toHaveFocus();

    await user.type(screen.getByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Last name'), 'Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: /Purchase for/ }));

    expect(screen.getByRole('heading', { name: "You're booked!" })).toHaveFocus();
    expect(screen.getByTestId('confirmation-code')).toHaveTextContent('TEST42');
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('marks the current step in the progress indicator', async () => {
    const user = userEvent.setup();
    render(<App />);
    const progress = screen.getByRole('navigation', { name: 'Booking progress' });

    expect(within(progress).getByText('Search').closest('li')).toHaveAttribute('aria-current', 'step');

    await searchSmfToLas(user);
    expect(within(progress).getByText('Select flight').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(within(progress).getByText('Search').closest('li')).toHaveTextContent('(completed)');
  });

  it('keeps the previous search when going back', async () => {
    const user = userEvent.setup();
    render(<App />);

    await searchSmfToLas(user);
    await user.click(screen.getByRole('button', { name: 'Change search' }));

    expect(screen.getByLabelText('From')).toHaveValue('SMF');
    expect(screen.getByLabelText('To')).toHaveValue('LAS');
  });

  it('starts over after booking another trip', async () => {
    const user = userEvent.setup();
    render(<App />);

    await searchSmfToLas(user);
    await user.click(within(firstFlightCard()).getByRole('button', { name: /Flexible/ }));
    await user.type(screen.getByLabelText('First name'), 'Ada');
    await user.type(screen.getByLabelText('Last name'), 'Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.click(screen.getByRole('button', { name: /Purchase for/ }));
    await user.click(screen.getByRole('button', { name: 'Book another trip' }));

    expect(screen.getByRole('heading', { name: 'Find a flight' })).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toHaveValue('');
  });
});

describe('bookingReducer', () => {
  it('throws on an unknown action', () => {
    expect(() => bookingReducer(initialState, { type: 'fly' })).toThrow('Unknown action: fly');
  });
});
