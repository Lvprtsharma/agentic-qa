import { type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';

// Dashboard (/bank/dashboard), the landing page after sign-in.
export class DashboardPage extends BasePage {
  readonly welcomeMessage: Locator;
  readonly sidebarUserInfo: Locator;

  constructor(page: Page) {
    super(page);
    this.welcomeMessage = page.getByTestId('dashboard-welcome-message');
    this.sidebarUserInfo = page.getByTestId('sidebar-user-info');
  }
}
