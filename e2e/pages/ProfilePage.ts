import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';
import { ROUTES } from '../testData';

// Profile (/bank/profile). Field values come from the bank store.
export class ProfilePage extends BasePage {
  readonly container: Locator;
  readonly username: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly phone: Locator;
  readonly address: Locator;

  constructor(page: Page) {
    super(page);
    this.container = page.getByTestId('profile-page');
    this.username = page.getByTestId('profile-username');
    this.firstName = page.getByTestId('profile-first-name');
    this.lastName = page.getByTestId('profile-last-name');
    this.email = page.getByTestId('profile-email');
    this.phone = page.getByTestId('profile-phone');
    this.address = page.getByTestId('profile-address');
  }

  async goto(): Promise<void> {
    await this.open(ROUTES.profile);
    await expect(this.container).toBeVisible();
  }
}
