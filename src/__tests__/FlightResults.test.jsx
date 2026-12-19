import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FlightResults from '../components/FlightResults.jsx';
import { searchFlights } from '../data/flights.js';

const search = { from: 'SMF', to: 'LAS', date: '2099-03-14', passengers: 2 };

function setup(flights = searchFlights(search.from, search.to)) {
  const onSelect = jest.fn();
  const onBack = jest.fn();
  const user = userEvent.setup();
  render(<FlightResults search={search} flights={flights} onSelect={onSelect} onBack={onBack} />);
  return { flights, onSelect, onBack, user };
}

describe('FlightResults', () => {
  it('moves focus to the results heading', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Sacramento, CA to Las Vegas, NV' })).toHaveFocus();
  });

  it('lists each flight with its fare options', () => {
    const { flights } = setup();
    const cards = within(screen.getByRole('list', { name: 'Available flights' })).getAllByRole('listitem');

    expect(cards).toHaveLength(flights.length);
    expect(within(cards[0]).getAllByRole('button')).toHaveLength(3);
    expect(within(cards[2]).getByText(/1 stop/)).toBeInTheDocument();
  });

  it('describes each fare button with its flight details', () => {
    setup();
    const [firstCard] = within(screen.getByRole('list', { name: 'Available flights' })).getAllByRole('listitem');

    expect(within(firstCard).getByRole('button', { name: /Basic/ })).toHaveAccessibleDescription(
      /6:15 AM.*Flight \d+/,
    );
  });

  it('passes the chosen flight and fare to onSelect', async () => {
    const { flights, onSelect, user } = setup();
    const [firstCard] = within(screen.getByRole('list', { name: 'Available flights' })).getAllByRole('listitem');

    await user.click(within(firstCard).getByRole('button', { name: /Standard/ }));

    expect(onSelect).toHaveBeenCalledWith(flights[0], flights[0].fares[1]);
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
