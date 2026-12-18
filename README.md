# Rvvup Payment Methods Plugin for Hyva Checkout

## What's This?

This plugin integrates Rvvup payment solutions seamlessly into the Hyva Checkout process for Magento 2. Leveraging the power of Rvvup's versatile payment options, it offers a streamlined, secure, and user-friendly payment experience for customers. It's designed to work out of the box with the Hyva Checkout, enhancing its functionality with minimal setup.

## Installation

To install the plugin, you can use the following commands:

```bash
composer require rvvup/module-magento-payments-hyva-checkout
```

After that, run setup:upgrade to install the plugin:

```bash
bin/magento setup:upgrade
```
## Supported versions

The module installs on Hyvä Checkout `^1.1` (below 1.3.8 it also needs `hyva-themes/magento2-hyva-checkout-frontend-api`, see `composer.json`). Hyvä Checkout 1.4 (Magewire 3) is not supported.

The end to end tests, including the saved cards flows, run against Magento 2.4.7 with these Hyvä Checkout versions:

| Hyvä Checkout | Tested |
|---|---|
| 1.3.8 | Every pull request and every night |
| 1.3.9 to 1.3.11, 1.3.13 and 1.3.14 | Every night |
| 1.3.12 | Every pull request and every night |
| latest (1.3.16 at the time of writing) | Every pull request and every night |

The nightly run (08:00 UTC) can also be started by hand from the Actions tab (run it on `main` after a merge, as a merge alone does not start it).

Saved cards (the "Save this card" opt in, paying with a saved card and managing cards in My Account) are only verified on 1.3.8 and later, and only for the inline card flow. Older versions of Hyvä Checkout are not covered by the tests.

## Dockerized Setup of Test Store

If you would like to have a quick local installation of the plugin on a magento store (for testing), you can follow these steps:

- Copy .env.sample to .env and update the values as needed.
- Run the following command to start the docker containers:
```
docker compose up -d --build
```
## End to End Testing
This plugin comes with Playwright tests to ensure it's functionality.

### Get Started (install dependencies):
```bash
npm i
npx playwright install
```

### (Recommended), Running the E2E tests against a dockerized store installation

This will spin up a docker container with magento with hyva + rvvup plugin installed and run the test against this
container.
```bash
./scripts/run-e2e-tests.sh
```

### If you have an existing store, to run the tests, use the following command:

```bash
ENV TEST_BASE_URL=https://magento.test npx playwright test --ui # change your base url to point to the right domain
```

The tests assert order state in the backend through the admin REST API. The credentials default to `admin` / `password1`
(the dockerized store). For a store with different admin credentials, pass them as environment variables:

```bash
TEST_BASE_URL=https://magento.test MAGENTO_ADMIN_USERNAME=exampleuser MAGENTO_ADMIN_PASSWORD=examplepassword123 npx playwright test
```

**Please note:** There are tests included for credit card for both the inline and the modal versions. It depends on the configuration of the payment method which test will succeed.
