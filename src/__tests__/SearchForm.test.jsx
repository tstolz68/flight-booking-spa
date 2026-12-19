import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchForm, { defaultSearch } from '../components/SearchForm.jsx';

function setup() {
  const onSearch = jest.fn();
  const user = userEvent.setup();
  render(<SearchForm onSearch={onSearch} />);
  return { onSearch, user };
}

describe('SearchForm', () => {
  it('submits the search when every field is valid', async () => {
    const { onSearch, user } = setup();

    await user.selectOptions(screen.getByLabelText('From'), 'SMF');
    await user.selectOptions(screen.getByLabelText('To'), 'LAS');
    await user.selectOptions(screen.getByLabelText('Passengers'), '2');
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(onSearch).toHaveBeenCalledWith({
      from: 'SMF',
      to: 'LAS',
      date: defaultSearch().date,
      passengers: 2,
    });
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

    await user.selectOptions(screen.getByLabelText('From'), 'DEN');
    await user.selectOptions(screen.getByLabelText('To'), 'DEN');
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(screen.getByText('Arrival airport must be different from departure.')).toBeInTheDocument();
  });

  it('rejects a departure date in the past', async () => {
    const { user } = setup();

    await user.selectOptions(screen.getByLabelText('From'), 'SMF');
    await user.selectOptions(screen.getByLabelText('To'), 'LAS');
    fireEvent.change(screen.getByLabelText('Departure date'), { target: { value: '2000-01-01' } });
    await user.click(screen.getByRole('button', { name: 'Search flights' }));

    expect(screen.getByRole('alert')).toHaveTextContent('There is 1 problem with your search.');
    expect(screen.getByText("Departure date can't be in the past.")).toBeInTheDocument();
  });

  it('starts with previous values when returning to search', () => {
    const previous = { from: 'OAK', to: 'PHX', date: '2099-05-01', passengers: 3 };
    render(<SearchForm initialValues={previous} onSearch={jest.fn()} />);

    expect(screen.getByLabelText('From')).toHaveValue('OAK');
    expect(screen.getByLabelText('To')).toHaveValue('PHX');
    expect(screen.getByLabelText('Departure date')).toHaveValue('2099-05-01');
    expect(screen.getByLabelText('Passengers')).toHaveValue('3');
  });
});
