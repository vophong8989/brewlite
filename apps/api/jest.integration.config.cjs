module.exports = {
  rootDir: '.',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/integration/*.integration.cjs'],
  moduleFileExtensions: ['js', 'cjs', 'json'],
  transform: {},
  maxWorkers: 1,
  testTimeout: 90000,
  verbose: true,
};
