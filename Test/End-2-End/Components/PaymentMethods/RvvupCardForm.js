import { expect } from "@playwright/test";

/**
 * The inline card fields rendered by the Rvvup JS SDK (Basis Theory elements). Each field lives in
 * its own cross origin iframe whose id is a random uuid, so everything is addressed through the
 * stable wrapper the SDK mounts them into.
 */
// A number the card bank switcher recognises as a Barclays one, so it offers to pay with that bank. It is not a
// payable card, never submit it as one.
export const BANK_SWITCHER_TEST_CARD_NUMBER = "4929430000000009";

export default class RvvupCardForm {
  static APPROVED_CARD = "4111111111111111";

  // Mastercard test cards of the 3DS sandbox: the first authenticates without a challenge, the
  // second always mandates one.
  static FRICTIONLESS_CARD = "5204247750001471";

  static CHALLENGE_CARD = "5200000000001104";

  static EXPIRY = "12/33";

  static CVV = "123";

  constructor(page) {
    this.page = page;
  }

  container() {
    return this.page.locator("#rvvup-card-form-container");
  }

  numberField() {
    return this.page.frameLocator("#rvvup-card-number iframe").locator("input");
  }

  expiryField() {
    return this.page
      .frameLocator("#rvvup-card-expiration-date iframe")
      .locator("input");
  }

  cvvField() {
    return this.page.frameLocator("#rvvup-card-cvv iframe").locator("input");
  }

  async shouldBeMounted() {
    await expect(this.container()).toBeVisible();
    await expect(this.numberField()).toBeVisible();
    await expect(this.expiryField()).toBeVisible();
    await expect(this.cvvField()).toBeVisible();
  }

  async fill(cardNumber = RvvupCardForm.APPROVED_CARD) {
    await this.shouldBeMounted();

    await this.numberField().fill(cardNumber);
    await this.expiryField().fill(RvvupCardForm.EXPIRY);
    await this.cvvField().fill(RvvupCardForm.CVV);
  }

  /**
   * The bank switcher reacts to the number as it is typed, which filling the field does not do.
   */
  async typeCardDetails(cardNumber) {
    await this.shouldBeMounted();

    await this.numberField().click();
    await this.numberField().pressSequentially(cardNumber, { delay: 80 });
    await this.expiryField().fill(RvvupCardForm.EXPIRY);
    await this.cvvField().fill(RvvupCardForm.CVV);
  }

  bankSwitcher() {
    return this.page.getByRole("button", { name: /pay with barclays/i });
  }

  async chooseBankInSwitcher() {
    await this.bankSwitcher().click();
    await this.page.getByText("Barclays", { exact: true }).first().click();
  }

  async cancelBankInSwitcher() {
    await this.page
      .getByRole("button", { name: "Cancel", exact: true })
      .click();
  }

  async placeOrder() {
    await this.page.getByRole("button", { name: "Place Order" }).click();
  }
}
