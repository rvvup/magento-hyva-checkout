import { expect } from "@playwright/test";
import clickCheckoutControl from "../CheckoutControl";
import RvvupCardForm from "./RvvupCardForm";

/**
 * The saved card controls the Hyva card block renders around the SDK form.
 */
export default class SavedCards {
  constructor(page) {
    this.page = page;
    this.cardForm = new RvvupCardForm(page);
  }

  saveCheckbox() {
    return this.page.locator("#rvvup-save-card");
  }

  list() {
    return this.page.locator("#rvvup-saved-cards");
  }

  options() {
    return this.list().locator('input[name="rvvup-saved-card"]');
  }

  async selectCard() {
    await clickCheckoutControl(this.page.getByLabel("Pay by Card"));
    await expect(this.page.locator("#magewire-loader")).toBeHidden();
  }

  async selectSavedCard() {
    await this.options().first().check();
    await expect(this.page.locator("#rvvup-card-new")).toBeHidden();
  }

  /**
   * Answers the 3DS challenge the sandbox mandates for the challenge test card.
   */
  async completeThreeDsChallenge() {
    const frame = this.page.frameLocator("#Cardinal-CCA-IFrame");
    const code = frame.getByPlaceholder("Enter Code Here");
    await code.waitFor({ state: "visible", timeout: 30000 });
    await code.fill("1234");
    await code.press("Enter");
  }
}
