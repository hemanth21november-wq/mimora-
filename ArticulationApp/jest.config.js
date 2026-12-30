module.exports = {
  testTimeout: 20000, // Whole-app tests are slow while something else is building.
  preset: '@react-native/jest-preset',
  setupFiles: ['./jest.setup.js'],
  testMatch: ['<rootDir>/__tests__/**/*.test.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(@react-native|react-native|@react-navigation|react-native-.*|@react-native-async-storage|@mhpdev)/)',
  ],
};
