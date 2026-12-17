import { rvvupOverlayFrame } from "./Components/RvvupOverlay";
import { test, expect } from "@playwright/test";
import VisitCheckoutPayment from "./Pages/VisitCheckoutPayment";
import clickCheckoutControl from "./Components/CheckoutControl";

test("Can place an order using different billing and shipping address", async ({
  page,
  browser,
}) => {
  const visitCheckoutPayment = new VisitCheckoutPayment(page);
  await visitCheckoutPayment.visit();
  await page
    .getByLabel("My billing and shipping address are the same")
    .setChecked(false);

  await page.getByLabel("First name").fill("Liam");
  await page.getByLabel("Last name").fill("Fox");
  await page.getByLabel("Street address").fill("123 Small St");
  await page.getByLabel("Form Field").fill("2nd Line");
  await page.getByLabel("City").fill("Derby");
  await page.getByLabel("Country").selectOption("United Kingdom");
  await page.getByLabel("ZIP").fill("SW1B 1BB");
  await page.getByLabel("Phone number").fill("+447599999999");

  await clickCheckoutControl(page.getByLabel("Pay by Bank"));
  await visitCheckoutPayment.loadersShouldBeHidden();
  // The SDK renders the infographic itself, so it also shows the element has been created.
  await expect(
    page.locator("rvvup-widget[data-type=infographic]"),
  ).toBeVisible();

  await clickCheckoutControl(page.getByRole("button", { name: "Place order" }));

  // Bank Selector, in the Rvvup overlay the SDK opens
  const frame = rvvupOverlayFrame(page);
  await frame.getByRole("button", { name: "Mock Bank" }).click();
  await frame.getByRole("button", { name: "Continue on desktop" }).click();

  await page.waitForURL("**/checkout/onepage/success/");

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
