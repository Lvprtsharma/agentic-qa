import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';
import { ROUTES } from '../testData';

// Password reset page (/bank/forgot-password). Only navigation is in scope for SB-3 (assumption A7).
export class ForgotPasswordPage extends BasePage {
  readonly container: Locator;
  readonly emailInput: Locator;
  readonly submit: Locator;
  readonly backToLoginLink: Locator;

  constructor(page: Page) {
    super(page);
    this.container = page.getByTestId('forgot-password-page');
    this.emailInput = page.getByTestId('forgot-email-input');
    this.submit = page.getByTestId('forgot-password-submit-btn');
    this.backToLoginLink = page.getByTestId('back-to-login-link');
  }

  async goto(): Promise<void> {
    await this.open(ROUTES.forgotPassword);
    await expect(this.submit).toBeVisible();
  }

  async backToLogin(): Promise<void> {
    await this.backToLoginLink.click();
  }
}
