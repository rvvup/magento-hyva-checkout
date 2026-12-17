import { expect, test } from "@playwright/test";
import VisitCheckoutPayment from "./Pages/VisitCheckoutPayment";
import clickCheckoutControl from "./Components/CheckoutControl";
import RvvupCardForm, {
  BANK_SWITCHER_TEST_CARD_NUMBER,
} from "./Components/PaymentMethods/RvvupCardForm";
import getCardFlow, { INLINE } from "./Components/CardFlow";
import Admin from "./Components/Admin";
import CheckoutSuccess from "./Pages/CheckoutSuccess";
import Customer from "./Components/Customer";
import SavedCards from "./Components/PaymentMethods/SavedCards";
import {
  placeOrderOpeningOverlay,
  rvvupOverlayFrame,
} from "./Components/RvvupOverlay";

// The bank switcher is part of the inline card form, and the merchant needs the card bank switcher
// enabled (operations dashboard, card settings) and pay by bank available.
test.describe("card bank switcher", () => {
  let card;
  let visitCheckoutPayment;

  test.beforeEach(async ({ page }) => {
    test.skip(
      (await getCardFlow(page)) !== INLINE,
      "the merchant does not have the card INLINE flow",
    );

    visitCheckoutPayment = new VisitCheckoutPayment(page);
    await visitCheckoutPayment.visit();
    await clickCheckoutControl(page.getByLabel("Pay by Card"));
    await visitCheckoutPayment.loadersShouldBeHidden();

    card = new RvvupCardForm(page);
    await card.typeCardDetails(BANK_SWITCHER_TEST_CARD_NUMBER);
    await expect(card.bankSwitcher()).toBeVisible();
  });

  test("choosing a bank shows it in the switcher and cancelling brings the card back", async ({
    page,
  }) => {
    await card.chooseBankInSwitcher();
    await expect(page.getByText(/paying with barclays/i)).toBeVisible();

    await card.cancelBankInSwitcher();
    await expect(card.bankSwitcher()).toBeVisible();
  });

  test("switching payment methods and back starts the card form, and the choice of a bank, over", async ({
    page,
  }) => {
    await card.chooseBankInSwitcher();

    await clickCheckoutControl(page.getByLabel("Check / Money order"));
    await visitCheckoutPayment.loadersShouldBeHidden();
    await clickCheckoutControl(page.getByLabel("Pay by Card"));
    await visitCheckoutPayment.loadersShouldBeHidden();

    // The SDK mounts an empty card form again and forgets the bank, so Place order is a card payment
    // again: it must not open the pay by bank overlay.
    await card.shouldBeMounted();
    await clickCheckoutControl(
      page.getByRole("button", { name: "Place order" }),
    );
    await expect(page.getByText(/paying with barclays/i)).toHaveCount(0);
    await expect(page.locator("#rvvup-overlay")).toHaveCount(0);
  });

  test("Place order pays with the chosen bank through the pay by bank journey", async ({
    page,
  }) => {
    await card.chooseBankInSwitcher();
    await placeOrderOpeningOverlay(page);

    const frame = rvvupOverlayFrame(page);
    await expect(frame.locator("body")).toContainText(
      /You are paying with\s*Barclays/i,
    );
    // The bank sandboxes are not reachable from every environment, the mock bank is.
    await frame.getByRole("button", { name: "Change bank" }).first().click();
    await frame.getByRole("button", { name: "Mock Bank" }).click();
    await frame.getByRole("button", { name: "Continue on desktop" }).click();

    await page.waitForURL("**/checkout/onepage/success/", { timeout: 60000 });
    await expect(
      page.getByRole("heading", { name: "Thank you for your purchase!" }),
    ).toBeVisible();
  });
});

// Saving a card only applies to a card payment, so the opt in is not offered while a bank is chosen.
test("a customer is not offered to save the card while a bank is chosen", async ({
  page,
}) => {
  test.skip(
    (await getCardFlow(page)) !== INLINE,
    "the merchant does not have the card INLINE flow",
  );

  await new Customer(page).register();
  const visitCheckoutPayment = new VisitCheckoutPayment(page);
  await visitCheckoutPayment.visitAsCustomer();
  test.skip(
    !(await page.evaluate(
      () => rvvup_parameters?.settings?.card?.savedCardsEnabled === true,
    )),
    "the merchant has saved cards disabled",
  );

  const savedCards = new SavedCards(page);
  await savedCards.selectCard();
  const card = savedCards.cardForm;
  await card.typeCardDetails(BANK_SWITCHER_TEST_CARD_NUMBER);
  await expect(card.bankSwitcher()).toBeVisible();
  await expect(savedCards.saveCheckbox()).toBeVisible();

  await card.chooseBankInSwitcher();
  await expect(page.getByText(/paying with barclays/i)).toBeVisible();
  await expect(savedCards.saveCheckbox()).toBeHidden();

  await card.cancelBankInSwitcher();
  await expect(savedCards.saveCheckbox()).toBeVisible();
});

// The saved cards and the bank switcher share the card form. Choosing a saved card hides the card form
// without the SDK reporting that the bank is no longer chosen, so the saved card has to win.
test("a saved card takes priority over a bank chosen in the switcher", async ({
  page,
}) => {
  test.setTimeout(240000);
  test.skip(
    (await getCardFlow(page)) !== INLINE,
    "the merchant does not have the card INLINE flow",
  );

  await new Customer(page).register();
  const visitCheckoutPayment = new VisitCheckoutPayment(page);
  await visitCheckoutPayment.visitAsCustomer();
  test.skip(
    !(await page.evaluate(
      () => rvvup_parameters?.settings?.card?.savedCardsEnabled === true,
    )),
    "the merchant has saved cards disabled",
  );

  // A first order saves a card for the customer.
  const savedCards = new SavedCards(page);
  await savedCards.selectCard();
  await savedCards.cardForm.fill(RvvupCardForm.FRICTIONLESS_CARD);
  await savedCards.saveCheckbox().check();
  await savedCards.cardForm.placeOrder();
  await new CheckoutSuccess(page).waitForSuccess();

  // The second checkout chooses a bank in the switcher, then the saved card.
  await visitCheckoutPayment.visitAsCustomer();
  await savedCards.selectCard();
  await savedCards.options().last().check();
  await savedCards.cardForm.typeCardDetails(BANK_SWITCHER_TEST_CARD_NUMBER);
  await savedCards.cardForm.chooseBankInSwitcher();
  await savedCards.selectSavedCard();

  // The bank is kept for when the shopper goes back to a new card.
  await savedCards.options().last().check();
  await expect(page.getByText(/paying with barclays/i)).toBeVisible();
  await savedCards.selectSavedCard();

  await savedCards.cardForm.placeOrder();

  // The order is paid with the saved card: no bank overlay, and a paid card order.
  const checkoutSuccess = new CheckoutSuccess(page);
  await checkoutSuccess.waitForSuccess();
  await expect(page.locator("#rvvup-overlay")).toHaveCount(0);
  await new Admin(page).expectOrderState(
    await checkoutSuccess.getOrderNumber(),
    "processing",
  );
});
