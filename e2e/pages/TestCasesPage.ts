import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';
import { ROUTES } from '../testData';

// Test Cases (/bank/test-cases), used only to confirm admin has no extra page content.
export class TestCasesPage extends BasePage {
  readonly container: Locator;
  readonly title: Locator;

  constructor(page: Page) {
    super(page);
    this.container = page.getByTestId('test-cases-page');
    this.title = page.getByTestId('test-cases-page-title');
  }

  async goto(): Promise<void> {
    await this.open(ROUTES.testCases);
    await expect(this.container).toBeVisible();
  }
}
