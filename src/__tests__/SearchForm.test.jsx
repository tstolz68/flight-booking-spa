import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchForm, { defaultSearch } from '../components/SearchForm.jsx';
import { AIRPORTS } from '../test-utils/fixtures.js';

function setup({ onSearch = jest.fn().mockResolvedValue(undefined), initialValues } = {}) {
  const user = userEvent.setup();
  render(<SearchForm airports={AIRPORTS} initialValues={initialValues} onSearch={onSearch} />);
  return { onSearch, user };
}

async function chooseRoute(user, from = 'SMF', to = 'LAS') {
  await user.selectOptions(screen.getByLabelText('From'), from);
  await user.selectOptions(screen.getByLabelText('To'), to);
}

describe('SearchForm', () => {
  it('lists the airports it is given', () => {
    setup();
    const from = screen.getByLabelText('From');
    expect(within(from).getByRole('option', { name: 'Sacramento, CA (SMF)' })).toBeInTheDocument();
    // Each select has a placeholder option plus one option per airport.
    expect(within(from).getAllByRole('option')).toHaveLength(AIRPORTS.length + 1);
  });

  it('submits the search when every field is valid', async () => {
    const { onSearch, user } = setup();

    await chooseRoute(user);
    await user.selectOptions(screen.getByLabelText('Passengers'), '2');
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(onSearch).toHaveBeenCalledWith({
      from: 'SMF',
      to: 'LAS',
      date: defaultSearch().date,
      passengers: 2,
    });
  });

  it('shows a busy state while the search is in progress', async () => {
    const { user } = setup({ onSearch: jest.fn(() => new Promise(() => {})) });

    await chooseRoute(user);
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(screen.getByRole('button', { name: 'Searching…' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('ignores repeat clicks while a search is in progress', async () => {
    const { onSearch, user } = setup({ onSearch: jest.fn(() => new Promise(() => {})) });

    await chooseRoute(user);
    await user.click(screen.getByRole('button', { name: 'Search flights' }));
    await user.click(screen.getByRole('button', { name: 'Searching…' }));

    expect(onSearch).toHaveBeenCalledTimes(1);
  });

  it('shows the server error and lets the user try again', async () => {
    const onSearch = jest.fn().mockRejectedValue(new Error("We couldn't reach the server."));
    const { user } = setup({ onSearch });

    await chooseRoute(user);
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't reach the server.");
    expect(screen.getByRole('button', { name: 'Search flights' })).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('shows an error summary and flags invalid fields', async () => {
    const { onSearch, user } = setup();

    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(screen.getByRole('alert')).toHaveTextContent('There are 2 problems with your search.');
    expect(screen.getByLabelText('From')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('From')).toHaveAccessibleDescription('Select a departure airport.');
    expect(screen.getByLabelText('Departure date')).not.toHaveAttribute('aria-invalid');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('rejects the same departure and arrival airport', async () => {
    const { user } = setup();

    await chooseRoute(user, 'DEN', 'DEN');
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(screen.getByText('Arrival airport must be different from departure.')).toBeInTheDocument();
  });

  it('rejects a departure date in the past', async () => {
    const { user } = setup();

    await chooseRoute(user);
    fireEvent.change(screen.getByLabelText('Departure date'), { target: { value: '2000-01-01' } });
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(screen.getByRole('alert')).toHaveTextContent('There is 1 problem with your search.');
    expect(screen.getByText("Departure date can't be in the past.")).toBeInTheDocument();
  });

  it('starts with previous values when returning to search', () => {
    setup({ initialValues: { from: 'OAK', to: 'PHX', date: '2099-05-01', passengers: 3 } });

    expect(screen.getByLabelText('From')).toHaveValue('OAK');
    expect(screen.getByLabelText('To')).toHaveValue('PHX');
    expect(screen.getByLabelText('Departure date')).toHaveValue('2099-05-01');
    expect(screen.getByLabelText('Passengers')).toHaveValue('3');
  });
});
