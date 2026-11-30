import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';
import { ROUTES } from '../testData';

// Dashboard (/bank/dashboard), the landing page after sign-in.
export class DashboardPage extends BasePage {
  readonly welcomeMessage: Locator;
  readonly sidebarUserInfo: Locator;
  readonly sidebarLinks: Locator;
  readonly transferLink: Locator;
  readonly accountsLink: Locator;
  readonly profileLink: Locator;
  readonly testCasesLink: Locator;
  readonly logoutButton: Locator;
  readonly frozenBanner: Locator;
  readonly quickActionsNotice: Locator;
  readonly quickActionTransfer: Locator;
  readonly quickActionSendMoney: Locator;
  readonly quickActionBillPay: Locator;
  readonly quickActionApplyLoan: Locator;
  readonly quickActionTransactions: Locator;
  readonly netWorthLabel: Locator;
  readonly netWorthValue: Locator;
  readonly recentTransactionRows: Locator;

  constructor(page: Page) {
    super(page);
    this.welcomeMessage = page.getByTestId('dashboard-welcome-message');
    this.sidebarUserInfo = page.getByTestId('sidebar-user-info');
    this.sidebarLinks = page.getByTestId('bank-sidebar').getByRole('link');
    this.transferLink = page.getByTestId('sidebar-link-transfer');
    this.accountsLink = page.getByTestId('sidebar-link-accounts');
    this.profileLink = page.getByTestId('sidebar-link-profile');
    this.testCasesLink = page.getByTestId('sidebar-link-test-cases');
    this.logoutButton = page.getByTestId('topbar-logout-btn');
    this.frozenBanner = page.getByTestId('frozen-account-banner');
    this.quickActionsNotice = page.getByTestId('quick-actions-frozen-notice');
    this.quickActionTransfer = page.getByTestId('quick-action-transfer');
    this.quickActionSendMoney = page.getByTestId('quick-action-send-money');
    this.quickActionBillPay = page.getByTestId('quick-action-bill-pay');
    this.quickActionApplyLoan = page.getByTestId('quick-action-apply-loan');
    this.quickActionTransactions = page.getByTestId('quick-action-transactions');
    this.netWorthLabel = page.getByTestId('stat-card-net-worth-label');
    this.netWorthValue = page.getByTestId('stat-card-net-worth-value');
    this.recentTransactionRows = page.getByTestId('recent-txn-row');
  }

  async goto(): Promise<void> {
    await this.open(ROUTES.dashboard);
    await expect(this.welcomeMessage).toBeVisible();
  }

  recentTransaction(description: string): Locator {
    return this.recentTransactionRows.filter({ hasText: description });
  }

  async navHrefs(): Promise<string[]> {
    return this.sidebarLinks.evaluateAll((links) =>
      links
        .map((link) => link.getAttribute('href'))
        .filter((href): href is string => href !== null),
    );
  }

  async logout(): Promise<void> {
    await this.logoutButton.click();
  }

  async openTransfer(): Promise<void> {
    await this.transferLink.click();
  }

  async openAccounts(): Promise<void> {
    await this.accountsLink.click();
  }

  async openProfile(): Promise<void> {
    await this.profileLink.click();
  }

  async openTestCases(): Promise<void> {
    await this.testCasesLink.click();
  }
}
