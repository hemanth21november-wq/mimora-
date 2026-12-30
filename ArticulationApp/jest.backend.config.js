// Runs the app's real account and sync code against a local Firebase. Start it from ../mimora-backend with `npm test`.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/backend-tests/**/*.test.js'],
  setupFiles: ['<rootDir>/backend-tests/setup.js'],
  testTimeout: 20000,
};
