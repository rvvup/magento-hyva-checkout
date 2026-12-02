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
    // The challenge renders in a frame nested inside the Basis Theory 3DS frame, with no stable id,
    // so look for it by what it shows.
    let challenge = null;
    await expect
      .poll(
        async () => {
          for (const frame of this.page.frames()) {
            const heading = frame.getByRole("heading", {
              name: "3D Secure 2 Challenge",
            });
            if (await heading.isVisible().catch(() => false)) {
              challenge = frame;
              return true;
            }
          }
          return false;
        },
        { timeout: 60000, message: "the 3DS challenge did not appear" },
      )
      .toBe(true);

    await challenge.getByRole("textbox", { name: "Enter your passcode" }).fill("1234");
    await challenge.getByRole("button", { name: "Submit" }).click();
  }
}
