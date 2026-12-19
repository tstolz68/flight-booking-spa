import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PassengerForm from '../components/PassengerForm.jsx';
import { FLIGHTS, ROUTE } from '../test-utils/fixtures.js';

const search = { from: 'SMF', to: 'LAS', date: '2099-03-14', passengers: 2 };
const flight = FLIGHTS[0];
const fare = { ...flight.fares[0], price: 100 };

function setup(onPurchase = jest.fn().mockResolvedValue(undefined)) {
  const user = userEvent.setup();
  render(
    <PassengerForm
      search={search}
      route={ROUTE}
      flight={flight}
      fare={fare}
      onPurchase={onPurchase}
      onBack={jest.fn()}
    />,
  );
  return { onPurchase, user };
}

async function fillPassenger(user, number, { firstName, lastName, email }) {
  const group = within(screen.getByRole('group', { name: `Passenger ${number}` }));
  await user.type(group.getByLabelText('First name'), firstName);
  await user.type(group.getByLabelText('Last name'), lastName);
  if (email !== undefined) await user.type(group.getByLabelText('Email'), email);
}

async function fillValidPassengers(user) {
  await fillPassenger(user, 1, { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' });
  await fillPassenger(user, 2, { firstName: 'Grace', lastName: 'Hopper' });
}

describe('PassengerForm', () => {
  it('renders one group per passenger and asks only the first for an email', () => {
    setup();
    expect(screen.getAllByRole('group')).toHaveLength(2);
    expect(within(screen.getByRole('group', { name: 'Passenger 1' })).getByLabelText('Email')).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Passenger 2' })).queryByLabelText('Email')).not.toBeInTheDocument();
  });

  it('shows the route from the server in the trip summary', () => {
    setup();
    expect(screen.getByText('Sacramento, CA (SMF) to Las Vegas, NV (LAS)')).toBeInTheDocument();
  });

  it('shows the total, including taxes and fees, on the purchase button', () => {
    setup();
    // $100 x 2 = $200, plus 7.5% tax ($15) and two $5.60 segment fees ($11.20).
    expect(screen.getByRole('button', { name: 'Purchase for $226.20' })).toBeInTheDocument();
  });

  it('reports every missing field before purchase', async () => {
    const { onPurchase, user } = setup();

    await user.click(screen.getByRole('button', { name: /Purchase/ }));

    expect(screen.getByRole('alert')).toHaveTextContent('There are 5 problems with the passenger details.');
    expect(onPurchase).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address', async () => {
    const { onPurchase, user } = setup();

    await fillPassenger(user, 1, { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example' });
    await fillPassenger(user, 2, { firstName: 'Grace', lastName: 'Hopper' });
    await user.click(screen.getByRole('button', { name: /Purchase/ }));

    expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(/valid email address/);
    expect(onPurchase).not.toHaveBeenCalled();
  });

  it('submits all passengers when the form is valid', async () => {
    const { onPurchase, user } = setup();

    await fillValidPassengers(user);
    await user.click(screen.getByRole('button', { name: /Purchase/ }));

    expect(onPurchase).toHaveBeenCalledWith([
      { firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com' },
      { firstName: 'Grace', lastName: 'Hopper', email: '' },
    ]);
    expect(screen.getByRole('button', { name: 'Processing…' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('shows the server error and keeps the entered details when purchase fails', async () => {
    const { user } = setup(jest.fn().mockRejectedValue(new Error('That flight or fare is no longer available.')));

    await fillValidPassengers(user);
    await user.click(screen.getByRole('button', { name: /Purchase/ }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That flight or fare is no longer available.');
    expect(screen.getByRole('button', { name: 'Purchase for $226.20' })).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Passenger 1' })).getByLabelText('First name')).toHaveValue('Ada');
  });
});
