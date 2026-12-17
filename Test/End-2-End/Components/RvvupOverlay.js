import { expect } from "@playwright/test";

/**
 * Returns the frame locator for the Rvvup overlay the browser SDK opens for pay by bank.
 *
 * The hosted checkout inside the overlay can show a OneTrust cookie banner whose overlay intercepts
 * pointer events, so accept it whenever it appears.
 */
export function rvvupOverlayFrame(page) {
  const frame = page.frameLocator("#rvvup-overlay iframe");

  page.addLocatorHandler(
    frame.getByRole("button", { name: "Accept all cookies" }),
    async (button) => {
      await button.click();
    },
  );

  return frame;
}

/**
 * Leaves the overlay with its Exit button, which cancels the payment.
 *
 * On a slow runner the overlay can show the button before its page is ready to act on a click, and the
 * click is then silently lost: nothing is requested and the overlay stays. Click again until it is gone.
 */
export async function exitOverlay(page) {
  const frame = rvvupOverlayFrame(page);
  const exit = frame.getByRole("button", { name: "Exit" });
  // It only opens once the payment session exists, so there is nothing to leave before that.
  await expect(exit).toBeVisible();

  await expect(async () => {
    if (await page.locator("#rvvup-overlay").isVisible()) {
      await frame
        .getByRole("button", { name: "Exit" })
        .click({ timeout: 3000 });
    }
    await expect(page.locator("#rvvup-overlay")).toBeHidden({ timeout: 5000 });
  }).toPass({ timeout: 40000 });
}
