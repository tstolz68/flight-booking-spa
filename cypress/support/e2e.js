// Adds Testing Library queries (cy.findByRole, cy.findByLabelText, ...) so
// end-to-end tests find elements the way users do, matching the Jest tests.
import '@testing-library/cypress/add-commands';
// Adds cy.injectAxe() and cy.checkA11y() for automated WCAG checks.
import 'cypress-axe';

// Logs each accessibility violation to the terminal so CI failures are readable.
Cypress.Commands.add('checkAccessibility', () => {
  cy.checkA11y(null, null, (violations) => {
    violations.forEach(({ id, impact, description, nodes }) => {
      Cypress.log({
        name: 'a11y',
        message: `[${impact}] ${id}: ${description} (${nodes.length} element(s))`,
      });
    });
  });
});
