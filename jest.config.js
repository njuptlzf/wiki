module.exports = {
  testEnvironment: 'node',
  testPathIgnorePatterns: [
    '<rootDir>/dev/cypress/',
    '<rootDir>/node_modules/'
  ],
  collectCoverageFrom: [
    'server/**/*.js',
    '!server/**/*.test.js'
  ],
  setupFilesAfterEnv: [
    '<rootDir>/server/test/setup.js'
  ],
  testMatch: [
    '<rootDir>/server/test/helpers/page.test.js'
  ]
}