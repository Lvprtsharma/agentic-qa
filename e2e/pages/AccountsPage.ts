import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';
import { ROUTES } from '../testData';

// Accounts (/bank/accounts). Rows are client-rendered from the bank store.
export class AccountsPage extends BasePage {
  readonly container: Locator;
  readonly title: Locator;
  readonly table: Locator;
  readonly rows: Locator;

  constructor(page: Page) {
    super(page);
    this.container = page.getByTestId('accounts-page');
    this.title = page.getByTestId('accounts-page-title');
    this.table = page.getByTestId('accounts-table');
    this.rows = page.getByTestId('account-row');
  }

  // Navigate without asserting the page loaded; used when checking an auth redirect.
  async visit(): Promise<void> {
    await this.open(ROUTES.accounts);
  }

  async goto(): Promise<void> {
    await this.visit();
    await expect(this.container).toBeVisible();
  }

  accountRow(name: string): Locator {
    return this.rows.filter({ hasText: name });
  }
}
