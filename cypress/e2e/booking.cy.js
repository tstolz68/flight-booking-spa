// These tests run against the real stack: React, the Express API, and MySQL.
// Run `npm run db:reset` first so the database holds the seeded schedule.
describe('Flight booking', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.injectAxe();
    // Airports load from the API; wait for the form before interacting.
    cy.findByLabelText('From').should('be.visible');
  });

  function searchFlights(from, to, passengers = '1') {
    cy.findByLabelText('From').select(from);
    cy.findByLabelText('To').select(to);
    cy.findByLabelText('Passengers').select(passengers);
    cy.findByRole('button', { name: 'Search flights' }).click();
  }

  function firstFlightCard() {
    return cy.findByRole('list', { name: 'Available flights' }).findAllByRole('listitem').first();
  }

  it('books a trip for two passengers from search to confirmation', () => {
    cy.checkAccessibility();

    searchFlights('SMF', 'LAS', '2');
    cy.findByRole('heading', { name: 'Sacramento, CA to Las Vegas, NV' }).should('have.focus');
    cy.findByRole('list', { name: 'Available flights' }).findAllByRole('listitem').should('have.length', 5);
    cy.checkAccessibility();

    firstFlightCard().within(() => {
      cy.findByRole('button', { name: /Standard/ }).click();
    });
    cy.findByRole('heading', { name: "Who's flying?" }).should('have.focus');

    cy.findByRole('group', { name: 'Passenger 1' }).within(() => {
      cy.findByLabelText('First name').type('Ada');
      cy.findByLabelText('Last name').type('Lovelace');
      cy.findByLabelText('Email').type('ada@example.com');
    });
    cy.findByRole('group', { name: 'Passenger 2' }).within(() => {
      cy.findByLabelText('First name').type('Grace');
      cy.findByLabelText('Last name').type('Hopper');
    });
    cy.checkAccessibility();

    cy.findByRole('button', { name: /Purchase for \$/ }).click();

    cy.findByRole('heading', { name: "You're booked!" }).should('have.focus');
    cy.findByTestId('confirmation-code')
      .invoke('text')
      .should('match', /^[A-HJ-NP-Z2-9]{6}$/);
    cy.contains('li', 'Ada Lovelace');
    cy.contains('li', 'Grace Hopper');
    cy.contains('ada@example.com');
    cy.checkAccessibility();
  });

  it('shows accessible validation errors on the search form', () => {
    cy.findByRole('button', { name: 'Search flights' }).click();

    cy.findByRole('alert').should('contain.text', 'There are 2 problems with your search.');
    cy.findByLabelText('From')
      .should('have.attr', 'aria-invalid', 'true')
      .and('have.attr', 'aria-describedby', 'from-error');
    cy.get('#from-error').should('have.text', 'Select a departure airport.');
    cy.checkAccessibility();
  });

  it('blocks purchase until passenger details are valid', () => {
    searchFlights('OAK', 'DEN');
    firstFlightCard().within(() => {
      cy.findByRole('button', { name: /Basic/ }).click();
    });

    cy.findByRole('button', { name: /Purchase for \$/ }).click();
    cy.findByRole('alert').should('contain.text', 'There are 3 problems');

    cy.findByLabelText('First name').type('Ada');
    cy.findByLabelText('Last name').type('Lovelace');
    cy.findByLabelText('Email').type('not-an-email');
    cy.findByRole('button', { name: /Purchase for \$/ }).click();

    cy.findByRole('alert').should('contain.text', 'There is 1 problem');
    cy.contains('Enter a valid email address');
    cy.findByRole('heading', { name: "Who's flying?" }).should('be.visible');
  });

  it('keeps the previous search when the user goes back', () => {
    searchFlights('LAX', 'PHX', '3');
    cy.findByRole('button', { name: 'Change search' }).click();

    cy.findByLabelText('From').should('have.value', 'LAX');
    cy.findByLabelText('To').should('have.value', 'PHX');
    cy.findByLabelText('Passengers').should('have.value', '3');
  });

  it('works on a mobile-sized screen', () => {
    cy.viewport('iphone-x');
    searchFlights('SMF', 'LAS');
    firstFlightCard().within(() => {
      cy.findByRole('button', { name: /Flexible/ }).should('be.visible');
    });
    cy.checkAccessibility();
  });
});

// cy.intercept replaces the API response, so these tests can simulate failures
// that are hard to reproduce with a real server.
describe('Flight booking when the server has problems', () => {
  it('lets the user retry when airports fail to load', () => {
    cy.intercept('GET', '/api/airports', { statusCode: 500, body: { error: 'Server error' } }).as('airports');
    cy.visit('/');
    cy.wait('@airports');

    cy.findByRole('alert').should('contain.text', "We couldn't load the list of airports.");

    cy.intercept('GET', '/api/airports', { fixture: 'airports.json' }).as('airportsRetry');
    cy.findByRole('button', { name: 'Try again' }).click();
    cy.wait('@airportsRetry');
    cy.findByLabelText('From').find('option').should('have.length', 3);
  });

  it('keeps the passenger details and shows the error when a booking fails', () => {
    cy.intercept('POST', '/api/bookings', {
      statusCode: 404,
      body: { error: 'That flight or fare is no longer available.' },
    }).as('createBooking');
    cy.visit('/');
    cy.injectAxe();

    cy.findByLabelText('From').select('SMF');
    cy.findByLabelText('To').select('LAS');
    cy.findByRole('button', { name: 'Search flights' }).click();
    cy.findByRole('list', { name: 'Available flights' })
      .findAllByRole('listitem')
      .first()
      .within(() => {
        cy.findByRole('button', { name: /Basic/ }).click();
      });

    cy.findByLabelText('First name').type('Ada');
    cy.findByLabelText('Last name').type('Lovelace');
    cy.findByLabelText('Email').type('ada@example.com');
    cy.findByRole('button', { name: /Purchase for \$/ }).click();

    cy.wait('@createBooking').its('request.body').should('deep.include', { fareId: 'basic' });
    cy.findByRole('alert').should('contain.text', 'That flight or fare is no longer available.');
    cy.findByLabelText('First name').should('have.value', 'Ada');
    cy.findByRole('button', { name: /Purchase for \$/ }).should('be.visible');
    cy.checkAccessibility();
  });
});
