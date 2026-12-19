import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FlightResults from '../components/FlightResults.jsx';
import { FLIGHTS, ROUTE } from '../test-utils/fixtures.js';

const search = { from: 'SMF', to: 'LAS', date: '2099-03-14', passengers: 2 };

function setup(flights = FLIGHTS) {
  const onSelect = jest.fn();
  const onBack = jest.fn();
  const user = userEvent.setup();
  render(<FlightResults search={search} route={ROUTE} flights={flights} onSelect={onSelect} onBack={onBack} />);
  return { onSelect, onBack, user };
}

function flightCards() {
  return within(screen.getByRole('list', { name: 'Available flights' })).getAllByRole('listitem');
}

describe('FlightResults', () => {
  it('moves focus to the results heading', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Sacramento, CA to Las Vegas, NV' })).toHaveFocus();
  });

  it('lists each flight with its fare options', () => {
    setup();
    const cards = flightCards();

    expect(cards).toHaveLength(FLIGHTS.length);
    expect(within(cards[0]).getAllByRole('button')).toHaveLength(3);
    expect(within(cards[0]).getByText(/Nonstop/)).toBeInTheDocument();
    expect(within(cards[2]).getByText(/1 stop/)).toBeInTheDocument();
  });

  it('describes each fare button with its flight details', () => {
    setup();
    expect(within(flightCards()[0]).getByRole('button', { name: /Basic/ })).toHaveAccessibleDescription(
      /6:15 AM – 7:40 AM.*Flight 1201/,
    );
  });

  it('passes the chosen flight and fare to onSelect', async () => {
    const { onSelect, user } = setup();

    await user.click(within(flightCards()[0]).getByRole('button', { name: /Standard/ }));

    expect(onSelect).toHaveBeenCalledWith(FLIGHTS[0], FLIGHTS[0].fares[1]);
  });

  it('flags flights that arrive the next day', () => {
    setup([{ ...FLIGHTS[4], arriveTime: '00:20', arrivesNextDay: true }]);
    expect(within(flightCards()[0]).getByText('(+1 day)')).toBeInTheDocument();
  });

  it('calls onBack when changing the search', async () => {
    const { onBack, user } = setup();
    await user.click(screen.getByRole('button', { name: 'Change search' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('shows a message when no flights are found', () => {
    setup([]);
    expect(screen.getByText(/No flights found/)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Available flights' })).not.toBeInTheDocument();
  });
});
