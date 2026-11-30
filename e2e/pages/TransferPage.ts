import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './base/BasePage';
import { ROUTES } from '../testData';

// Transfer (/bank/transfer). The frozen state disables every form control.
export class TransferPage extends BasePage {
  readonly container: Locator;
  readonly frozenBanner: Locator;
  readonly form: Locator;
  readonly formControls: Locator;
  readonly disabledFormControls: Locator;
  readonly reviewButton: Locator;

  constructor(page: Page) {
    super(page);
    this.container = page.getByTestId('transfer-page');
    this.frozenBanner = page.getByTestId('transfer-frozen-banner');
    this.form = page.getByTestId('transfer-form');
    this.formControls = this.form.locator('input, select, button');
    this.disabledFormControls = this.form.locator('input:disabled, select:disabled, button:disabled');
    this.reviewButton = page.getByTestId('review-transfer-btn');
  }

  async goto(): Promise<void> {
    await this.open(ROUTES.transfer);
    await expect(this.container).toBeVisible();
  }
}
