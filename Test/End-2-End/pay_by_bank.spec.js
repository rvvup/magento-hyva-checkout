import { test, expect } from "@playwright/test";
import VisitCheckoutPayment from "./Pages/VisitCheckoutPayment";
import clickCheckoutControl from "./Components/CheckoutControl";
import { rvvupOverlayFrame } from "./Components/RvvupOverlay";

const selectPayByBank = async (page, visitCheckoutPayment) => {
  await clickCheckoutControl(page.getByLabel("Pay by Bank"));
  await visitCheckoutPayment.loadersShouldBeHidden();
  // The SDK renders the infographic itself, so it also shows the element has been created.
  await expect(
    page.locator("rvvup-widget[data-type=infographic]"),
  ).toBeVisible();
};

test("Can place an order using pay by bank", async ({ page }) => {
  const visitCheckoutPayment = new VisitCheckoutPayment(page);
  await visitCheckoutPayment.visit();
  await selectPayByBank(page, visitCheckoutPayment);

  await clickCheckoutControl(page.getByRole("button", { name: "Place order" }));

  // The bank sandboxes are not reachable from every environment, the mock bank is.
  const frame = rvvupOverlayFrame(page);
  await frame.getByRole("button", { name: "Mock Bank" }).click();
  await frame.getByRole("button", { name: "Continue on desktop" }).click();

  await page.waitForURL("**/checkout/onepage/success/", { timeout: 60000 });

  await expect(
    page.getByRole("heading", { name: "Thank you for your purchase!" }),
  ).toBeVisible();

  const warningMessage = await page.$eval(
    ".message.warning",
    (el) => el.textContent,
  );
  expect(warningMessage).toContain(
    "Your payment is being processed and is pending confirmation. You will receive an email confirmation when the payment is confirmed.",
  );
});

test("The shopper can cancel the payment by leaving the overlay", async ({
  page,
}) => {
  const visitCheckoutPayment = new VisitCheckoutPayment(page);
  await visitCheckoutPayment.visit();
  await selectPayByBank(page, visitCheckoutPayment);

  await clickCheckoutControl(page.getByRole("button", { name: "Place order" }));

  // Leaving the overlay before a bank has been chosen cancels the payment. It needs no bank sandbox.
  const frame = rvvupOverlayFrame(page);
  await frame.getByRole("button", { name: "Exit" }).click();

  await expect(page.getByText("Payment canceled")).toBeVisible();
  await expect(page).toHaveURL(/\/checkout/);
  await expect(page.locator("#rvvup-overlay")).toBeHidden();

  // The checkout is still usable: the shopper can try again.
  await clickCheckoutControl(page.getByRole("button", { name: "Place order" }));
  await expect(frame.getByRole("button", { name: "Mock Bank" })).toBeVisible();
});

test("Pay by bank still works after switching to another payment method and back", async ({
  page,
}) => {
  const visitCheckoutPayment = new VisitCheckoutPayment(page);
  await visitCheckoutPayment.visit();
  await selectPayByBank(page, visitCheckoutPayment);

  await clickCheckoutControl(page.getByLabel("Pay by Card"));
  await visitCheckoutPayment.loadersShouldBeHidden();
  await selectPayByBank(page, visitCheckoutPayment);

  // The SDK element and its listeners are created once, however often the method is selected again.
  await clickCheckoutControl(page.getByRole("button", { name: "Place order" }));
  const frame = rvvupOverlayFrame(page);
  await expect(frame.getByRole("button", { name: "Mock Bank" })).toBeVisible();
  await frame.getByRole("button", { name: "Exit" }).click();
  await expect(page.getByText("Payment canceled")).toBeVisible();
});
