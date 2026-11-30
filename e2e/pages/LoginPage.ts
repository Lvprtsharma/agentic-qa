import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';
import { ROUTES } from '../testData';

// Sign-in page (/bank/login). Locators from doc/jira-sb-3-app-mapping.md.
export class LoginPage extends BasePage {
  readonly title: Locator;
  readonly card: Locator;
  readonly username: Locator;
  readonly password: Locator;
  readonly passwordToggle: Locator;
  readonly submit: Locator;
  readonly forgotPasswordLink: Locator;
  readonly errorBanner: Locator;
  readonly errorMessage: Locator;
  readonly dismissErrorButton: Locator;
  readonly boldElements: Locator;
  readonly rememberMe: Locator;

  constructor(page: Page) {
    super(page);
    this.title = page.getByTestId('login-page-title');
    this.card = page.getByTestId('login-card');
    this.username = page.getByTestId('login-username-input');
    this.password = page.getByTestId('login-password-input');
    // No data-testid on the toggle; its accessible name switches between Show and Hide.
    this.passwordToggle = page.getByTestId('login-form').getByRole('button', { name: /^(Show|Hide) password$/ });
    this.submit = page.getByTestId('login-submit-btn');
    this.forgotPasswordLink = page.getByTestId('forgot-password-link');
    this.errorBanner = page.getByTestId('login-error-banner');
    this.errorMessage = page.getByTestId('login-error-message');
    // No data-testid on the dismiss control.
    this.dismissErrorButton = this.errorBanner.getByRole('button', { name: 'Dismiss error' });
    // Probe for SB-3-SEC-003: <b> elements rendered anywhere on the page.
    this.boldElements = page.locator('b');
    // The testid is the visible checkbox role; its aria-checked state tracks the hidden input.
    this.rememberMe = page.getByTestId('login-remember-me-checkbox');
  }

  async goto(): Promise<void> {
    await this.open(ROUTES.login);
    await expect(this.submit).toBeVisible();
  }

  async fillCredentials(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
  }

  async signIn(username: string, password: string): Promise<void> {
    await this.fillCredentials(username, password);
    await this.submit.click();
  }

  async signInWithEnter(username: string, password: string): Promise<void> {
    await this.fillCredentials(username, password);
    await this.password.press('Enter');
  }

  async submitForm(): Promise<void> {
    await this.submit.click();
  }

  async togglePasswordVisibility(): Promise<void> {
    await this.passwordToggle.click();
  }

  async dismissError(): Promise<void> {
    await this.dismissErrorButton.click();
  }

  async toggleRememberMe(): Promise<void> {
    await this.rememberMe.click();
  }

  async openForgotPassword(): Promise<void> {
    await this.forgotPasswordLink.click();
  }

  errorMessageHtml(): Promise<string> {
    return this.errorMessage.innerHTML();
  }

  // True when the login card or the page scrolls horizontally (layout broken by long input).
  async horizontalOverflow(): Promise<{ card: boolean; page: boolean }> {
    const card = await this.card.evaluate((element) => element.scrollWidth > element.clientWidth);
    const pageOverflow = await this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    return { card, page: pageOverflow };
  }
}
