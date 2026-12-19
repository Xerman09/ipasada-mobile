// Unit tests for plain logic (no screens): run with `npm test`.
// Babel uses the Expo preset directly, so the apps' NativeWind setup is not needed here.
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/scripts', '<rootDir>/packages/shared/src', '<rootDir>/apps/customer/src', '<rootDir>/apps/rider/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  transform: {
    '^.+\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'], babelrc: false, configFile: false }],
  },
};
