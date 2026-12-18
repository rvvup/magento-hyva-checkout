import PaypalPopup from "./PaypalPopup";

export default class Paypal {
  constructor(page) {
    this.page = page;
  }

  async approveFromButton(containerSelector) {
    const popupPromise = this.page.waitForEvent("popup");
    const paypalFrame = this.page
      .frameLocator(`${containerSelector} iframe`)
      .first();

    // The buttons also include Pay Later, whose name ("paypal paylater") contains "PayPal" too.
    await paypalFrame
      .getByRole("link", { name: "PayPal", exact: true })
      .click();

    await new PaypalPopup(await popupPromise).acceptPayment();
  }
}
