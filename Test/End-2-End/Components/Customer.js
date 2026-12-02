import { expect } from "@playwright/test";
import { v7 as uuidv7 } from "uuid";

const PASSWORD = "Rvvup-e2e-Passw0rd!";

/**
 * Every test registers its own customer, so the saved cards of one test can never be seen or used
 * by another.
 */
export default class Customer {
  constructor(page) {
    this.page = page;
  }

  async register() {
    // The form is only usable once the page scripts have run: input typed before that is lost when
    // they initialise. So the whole attempt is retried on a fresh page until the registration
    // redirects to the account, each attempt with its own email.
    await expect(async () => {
      await this.page.goto("./customer/account/create");
      await this.page.waitForLoadState("networkidle");
      await this.page.locator("#firstname").fill("Saved");
      await this.page.locator("#lastname").fill("Cards");
      await this.page.locator("#email_address").fill(`${uuidv7()}@example.com`);
      await this.page.locator("#password").fill(PASSWORD);
      await this.page.locator("#password-confirmation").fill(PASSWORD);
      await this.page
        .getByRole("button", { name: "Create an Account" })
        .click();
      await expect(this.page).toHaveURL(/customer\/account\/?$/, {
        timeout: 15000,
      });
    }).toPass({ timeout: 90000 });
  }

  async openStoredPaymentMethods() {
    await this.page.goto("./vault/cards/listaction/");
    await this.page.waitForLoadState("networkidle");
  }

  /**
   * The Hyva theme lists the cards as div rows rather than a table, so a card is found by its last
   * four digits, which the card renderer prints.
   */
  storedCard(last4) {
    return this.page.getByText(`ending ${last4}`).locator("visible=true");
  }

  async deleteStoredCard() {
    const removed = this.page.getByText(
      "Stored Payment Method was successfully removed",
    );

    await this.page
      .getByRole("button", { name: "Delete" })
      .first()
      .click();

    // Deleting asks for a confirmation in an Alpine modal.
    const confirmation = this.page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete" });
    await expect(confirmation).toBeVisible();
    await confirmation.click();

    await expect(removed).toBeVisible();
  }
}
