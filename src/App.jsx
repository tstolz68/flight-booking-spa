import { useCallback, useEffect, useReducer } from 'react';
import * as api from './api/client.js';
import Confirmation from './components/Confirmation.jsx';
import FlightResults from './components/FlightResults.jsx';
import PassengerForm from './components/PassengerForm.jsx';
import RequestError from './components/RequestError.jsx';
import SearchForm from './components/SearchForm.jsx';
import Stepper from './components/Stepper.jsx';

export const initialState = {
  step: 'search',
  airports: [],
  airportsStatus: 'loading',
  search: null,
  route: null,
  flights: [],
  flight: null,
  fare: null,
  booking: null,
};

export function bookingReducer(state, action) {
  switch (action.type) {
    case 'airportsLoading':
      return { ...state, airportsStatus: 'loading' };
    case 'airportsLoaded':
      return { ...state, airportsStatus: 'ready', airports: action.airports };
    case 'airportsFailed':
      return { ...state, airportsStatus: 'error' };
    case 'searchSucceeded':
      return {
        ...state,
        step: 'results',
        search: action.search,
        route: { origin: action.origin, destination: action.destination },
        flights: action.flights,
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
      // Airports don't change between bookings, so keep them instead of reloading.
      return { ...initialState, airports: state.airports, airportsStatus: state.airportsStatus };
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

export default function App() {
  const [state, dispatch] = useReducer(bookingReducer, initialState);
  const { step, airports, airportsStatus, search, route, flights, flight, fare, booking } = state;

  const loadAirports = useCallback(async () => {
    dispatch({ type: 'airportsLoading' });
    try {
      dispatch({ type: 'airportsLoaded', airports: await api.getAirports() });
    } catch {
      dispatch({ type: 'airportsFailed' });
    }
  }, []);

  useEffect(() => {
    loadAirports();
  }, [loadAirports]);

  // Request errors are thrown back to the form, which shows them next to the user's input.
  async function handleSearch(values) {
    const results = await api.searchFlights(values.from, values.to);
    dispatch({ type: 'searchSucceeded', search: values, ...results });
  }

  async function handlePurchase(passengers) {
    const confirmed = await api.createBooking({
      flightId: flight.id,
      fareId: fare.id,
      date: search.date,
      passengers,
    });
    dispatch({ type: 'purchase', booking: confirmed });
  }

  function renderSearchStep() {
    if (airportsStatus === 'loading') {
      return <p role="status">Loading airports…</p>;
    }
    if (airportsStatus === 'error') {
      return <RequestError message="We couldn't load the list of airports." onRetry={loadAirports} />;
    }
    return <SearchForm airports={airports} initialValues={search} onSearch={handleSearch} />;
  }

  return (
    <>
      <header className="site-header">
        <h1>Flight Booking</h1>
      </header>
      <main className="container">
        <Stepper currentStep={step} />

        {step === 'search' && renderSearchStep()}

        {step === 'results' && (
          <FlightResults
            search={search}
            route={route}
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
            route={route}
            flight={flight}
            fare={fare}
            onPurchase={handlePurchase}
            onBack={() => dispatch({ type: 'goToStep', step: 'results' })}
          />
        )}

        {step === 'confirmation' && (
          <Confirmation
            search={search}
            route={route}
            flight={flight}
            fare={fare}
            booking={booking}
            onReset={() => dispatch({ type: 'reset' })}
          />
        )}
      </main>
      <footer className="site-footer">
      </footer>
    </>
  );
}
