import { test, expect } from "@playwright/test";
import VisitCheckoutPayment from "./Pages/VisitCheckoutPayment";
import Customer from "./Components/Customer";
import SavedCards from "./Components/PaymentMethods/SavedCards";
import getCardFlow, { INLINE } from "./Components/CardFlow";

// Saved cards are an INLINE feature only. On a modal merchant a logged in customer must see neither
// the opt in nor saved cards. CI runs an INLINE merchant, so this skips there.
test.describe.configure({ timeout: 240000 });

test.beforeEach(async ({ page }) => {
  test.skip(
    (await getCardFlow(page)) === INLINE,
    "the merchant has the card INLINE flow",
  );
});

test("a customer on the card modal sees no save opt in and no saved cards", async ({
  page,
}) => {
  await new Customer(page).register();
  await new VisitCheckoutPayment(page).visitAsCustomer();

  const savedCards = new SavedCards(page);
  await savedCards.selectCard();

  await expect(page.locator("iframe.rvvup-summary")).toBeVisible();
  await expect(savedCards.saveCheckbox()).toHaveCount(0);
  await expect(savedCards.list()).toHaveCount(0);
});
