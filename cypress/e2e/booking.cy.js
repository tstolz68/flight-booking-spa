describe('Flight booking', () => {
  beforeEach(() => {
    cy.visit('/');
    cy.injectAxe();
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
