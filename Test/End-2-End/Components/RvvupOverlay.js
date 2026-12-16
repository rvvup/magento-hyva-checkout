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
