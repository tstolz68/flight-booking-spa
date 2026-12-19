import { useReducer } from 'react';
import Confirmation from './components/Confirmation.jsx';
import FlightResults from './components/FlightResults.jsx';
import PassengerForm from './components/PassengerForm.jsx';
import SearchForm from './components/SearchForm.jsx';
import Stepper from './components/Stepper.jsx';
import { searchFlights } from './data/flights.js';
import { generateConfirmationCode } from './utils/confirmation.js';
import { calculateTotal } from './utils/pricing.js';

export const initialState = {
  step: 'search',
  search: null,
  flights: [],
  flight: null,
  fare: null,
  booking: null,
};

export function bookingReducer(state, action) {
  switch (action.type) {
    case 'search':
      return {
        ...state,
        step: 'results',
        search: action.search,
        flights: searchFlights(action.search.from, action.search.to),
        flight: null,
        fare: null,
      };
    case 'selectFare':
      return { ...state, step: 'passengers', flight: action.flight, fare: action.fare };
    case 'purchase':
      return { ...state, step: 'confirmation', booking: action.booking };
    case 'goToStep':
      return { ...state, step: action.step };
    case 'reset':
      return initialState;
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

export default function App({ createConfirmationCode = generateConfirmationCode }) {
  const [state, dispatch] = useReducer(bookingReducer, initialState);
  const { step, search, flights, flight, fare, booking } = state;

  function handlePurchase(passengers) {
    dispatch({
      type: 'purchase',
      booking: {
        confirmationCode: createConfirmationCode(),
        passengers,
        totals: calculateTotal(fare.price, passengers.length),
      },
    });
  }

  return (
    <>
      <header className="site-header">
        <h1>Flight Booking</h1>
      </header>
      <main className="container">
        <Stepper currentStep={step} />

        {step === 'search' && (
          <SearchForm initialValues={search} onSearch={(values) => dispatch({ type: 'search', search: values })} />
        )}

        {step === 'results' && (
          <FlightResults
            search={search}
            flights={flights}
            onSelect={(selectedFlight, selectedFare) =>
              dispatch({ type: 'selectFare', flight: selectedFlight, fare: selectedFare })
            }
            onBack={() => dispatch({ type: 'goToStep', step: 'search' })}
          />
        )}

        {step === 'passengers' && (
          <PassengerForm
            search={search}
            flight={flight}
            fare={fare}
            onPurchase={handlePurchase}
            onBack={() => dispatch({ type: 'goToStep', step: 'results' })}
          />
        )}

        {step === 'confirmation' && (
          <Confirmation
            search={search}
            flight={flight}
            fare={fare}
            booking={booking}
            onReset={() => dispatch({ type: 'reset' })}
          />
        )}
      </main>
      <footer className="site-footer">
        <p>Demo project with mock data. No real bookings are made.</p>
      </footer>
    </>
  );
}
