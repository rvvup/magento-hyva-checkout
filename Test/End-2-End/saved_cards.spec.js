import { test, expect } from "@playwright/test";
import VisitCheckoutPayment from "./Pages/VisitCheckoutPayment";
import CheckoutSuccess from "./Pages/CheckoutSuccess";
import Customer from "./Components/Customer";
import Admin from "./Components/Admin";
import SavedCards from "./Components/PaymentMethods/SavedCards";
import RvvupCardForm from "./Components/PaymentMethods/RvvupCardForm";
import getCardFlow, { INLINE } from "./Components/CardFlow";

const LAST_4 = RvvupCardForm.FRICTIONLESS_CARD.slice(-4);

// Saved cards need the INLINE card flow and a merchant with saved cards enabled. A test run cannot
// change either, so a store without them skips the whole file. The modal counterpart is
// saved_cards_modal.spec.js.
test.describe.configure({ timeout: 240000 });

test.beforeEach(async ({ page }) => {
  test.skip(
    (await getCardFlow(page)) !== INLINE,
    "the merchant does not have the card INLINE flow",
  );
});

async function skipUnlessSavedCardsAreEnabled(page) {
  const enabled = await page.evaluate(
    () => rvvup_parameters?.settings?.card?.savedCardsEnabled === true,
  );
  test.skip(!enabled, "the merchant has saved cards disabled");
}

async function payWithNewCard(page, savedCards, cardNumber, { save, challenge }) {
  await savedCards.selectCard();
  await savedCards.cardForm.fill(cardNumber);
  if (save) {
    await savedCards.saveCheckbox().check();
  }
  await savedCards.cardForm.placeOrder();
  if (challenge) {
    await savedCards.completeThreeDsChallenge();
  }

  const success = new CheckoutSuccess(page);
  await success.waitForSuccess();
  return success.getOrderNumber();
}

async function registerAndSaveCard(page, cardNumber = RvvupCardForm.FRICTIONLESS_CARD) {
  const customer = new Customer(page);
  await customer.register();

  await new VisitCheckoutPayment(page).visitAsCustomer();
  await skipUnlessSavedCardsAreEnabled(page);

  const savedCards = new SavedCards(page);
  const orderNumber = await payWithNewCard(page, savedCards, cardNumber, {
    save: true,
    challenge: false,
  });
  await new Admin(page).expectOrderState(orderNumber, "processing");

  return customer;
}

test("a customer saves a card, pays with it and deletes it", async ({ page }) => {
  const customer = await registerAndSaveCard(page);

  await customer.openStoredPaymentMethods();
  await expect(customer.storedCard(LAST_4)).toHaveCount(1);

  // The next checkout offers the saved card, which is paid without entering card details.
  await new VisitCheckoutPayment(page).visitAsCustomer();
  const savedCards = new SavedCards(page);
  await savedCards.selectCard();
  await expect(savedCards.options()).toHaveCount(2);
  await expect(savedCards.list()).toContainText(LAST_4);
  await savedCards.selectSavedCard();
  await savedCards.cardForm.placeOrder();

  const success = new CheckoutSuccess(page);
  await success.waitForSuccess();
  await new Admin(page).expectOrderState(await success.getOrderNumber(), "processing");

  // Paying with a saved card must not save the card again.
  await customer.openStoredPaymentMethods();
  await expect(customer.storedCard(LAST_4)).toHaveCount(1);

  // Deleting removes it from My Account and the next checkout no longer offers it.
  await customer.deleteStoredCard();
  await customer.openStoredPaymentMethods();
  await expect(customer.storedCard(LAST_4)).toHaveCount(0);

  await new VisitCheckoutPayment(page).visitAsCustomer();
  await savedCards.selectCard();
  await savedCards.cardForm.shouldBeMounted();
  await expect(savedCards.list()).toHaveCount(0);
  await expect(savedCards.saveCheckbox()).toBeVisible();
});

test("a customer saves a card authenticated with a mandated 3DS challenge", async ({
  page,
}) => {
  const customer = new Customer(page);
  await customer.register();

  await new VisitCheckoutPayment(page).visitAsCustomer();
  await skipUnlessSavedCardsAreEnabled(page);

  const orderNumber = await payWithNewCard(
    page,
    new SavedCards(page),
    RvvupCardForm.CHALLENGE_CARD,
    { save: true, challenge: true },
  );
  await new Admin(page).expectOrderState(orderNumber, "processing");

  await customer.openStoredPaymentMethods();
  await expect(
    customer.storedCard(RvvupCardForm.CHALLENGE_CARD.slice(-4)),
  ).toHaveCount(1);
});

test("a customer cannot pay with the saved card of another customer", async ({
  page,
  browser,
}) => {
  await registerAndSaveCard(page);

  // The browser only ever sees the public hash of a saved card, never the Rvvup token.
  await new VisitCheckoutPayment(page).visitAsCustomer();
  const owner = new SavedCards(page);
  await owner.selectCard();
  const publicHash = await owner.options().first().inputValue();
  expect(publicHash).toBeTruthy();

  const otherContext = await browser.newContext();
  try {
    const otherPage = await otherContext.newPage();
    await new Customer(otherPage).register();
    await new VisitCheckoutPayment(otherPage).visitAsCustomer();

    const other = new SavedCards(otherPage);
    await other.selectCard();
    await expect(other.list()).toHaveCount(0);
    await other.cardForm.fill(RvvupCardForm.FRICTIONLESS_CARD);

    // Choose the other customer's card by planting its radio, as a tampered request would.
    await otherPage.evaluate((hash) => {
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "rvvup-saved-card";
      radio.value = hash;
      radio.checked = true;
      document.body.appendChild(radio);
    }, publicHash);

    await other.cardForm.placeOrder();

    await expect(
      otherPage.getByText(
        "This saved card can no longer be used. Please use a different card.",
      ),
    ).toBeVisible({ timeout: 60000 });
    await expect(otherPage).not.toHaveURL(/checkout\/onepage\/success/);
  } finally {
    await otherContext.close();
  }
});

test("a guest is not offered to save a card and never sees saved cards", async ({
  page,
}) => {
  await new VisitCheckoutPayment(page).visit();
  await skipUnlessSavedCardsAreEnabled(page);

  const savedCards = new SavedCards(page);
  await savedCards.selectCard();
  await savedCards.cardForm.shouldBeMounted();

  await expect(savedCards.saveCheckbox()).toHaveCount(0);
  await expect(savedCards.list()).toHaveCount(0);
});

test("the Stored Cards vault method is never offered", async ({ page, browser }) => {
  const vault = (target) => target.getByText("Stored Cards");

  await new VisitCheckoutPayment(page).visit();
  await new SavedCards(page).selectCard();
  await expect(vault(page)).toHaveCount(0);

  const customerContext = await browser.newContext();
  try {
    const customerPage = await customerContext.newPage();
    await new Customer(customerPage).register();
    await new VisitCheckoutPayment(customerPage).visitAsCustomer();
    await new SavedCards(customerPage).selectCard();
    await expect(vault(customerPage)).toHaveCount(0);
  } finally {
    await customerContext.close();
  }
});
