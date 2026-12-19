module.exports = {
  // Front-end tests run in jsdom. Server tests opt into Node with a @jest-environment docblock.
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '\\.css$': 'identity-obj-proxy',
  },
  testPathIgnorePatterns: ['/node_modules/', '/cypress/'],
  collectCoverageFrom: [
    'src/**/*.{js,jsx}',
    'server/**/*.js',
    '!src/main.jsx',
    '!src/test-utils/**',
    '!server/test-utils/**',
    // Entry points and database wiring are covered by `npm run test:db` and Cypress instead.
    '!server/index.js',
    '!server/db/setup.js',
    '!server/db/pool.js',
    '!server/repository.js',
  ],
};
