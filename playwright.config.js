// @ts-check
const { defineConfig, devices } = require('@playwright/test');

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// require('dotenv').config();

/**
 * @see https://playwright.dev/docs/test-configuration
 */
module.exports = defineConfig({
  timeout: 90000,
  expect: {
    timeout: 20000,
  },

  testDir: './Test/End-2-End',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* A failing test is retried once: more retries only make a run with an unavailable service last longer. */
  retries: process.env.CI ? 1 : 0,
  /* The tests do not share state (each one has its own cart and customer), so they can run side by side. Every
     checkout page creates a Rvvup checkout through the dev API, which the jobs of the matrix share, and it answers
     502 under load, so keep this low and raise it with PLAYWRIGHT_WORKERS only after measuring. */
  workers: process.env.CI ? Number(process.env.PLAYWRIGHT_WORKERS || 2) : undefined,
  /* In CI run every test: stopping after 2 failures left the rest of the suite unreported (e.g. 11 tests did not run). */
  maxFailures: process.env.CI ? 0 : 2,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI
    ? [['github'], ['list'], ['html', {open: 'never'}]]
    : [['list'], ['html', {open: 'never'}]],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: process.env.TEST_BASE_URL,

    actionTimeout: 15000,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // The test store is served over plain HTTP, which is not a secure context.
        // Trust Payments' ST.js (js/latest) calls crypto.randomUUID(), which only
        // exists in secure contexts, so treat the test origin as secure like HTTPS.
        // The flag is ignored by the default headless shell, so use new headless.
        channel: 'chromium',
        launchOptions: {
          args: process.env.TEST_BASE_URL
            ? [`--unsafely-treat-insecure-origin-as-secure=${new URL(process.env.TEST_BASE_URL).origin}`]
            : [],
        },
      },
    }]
});
