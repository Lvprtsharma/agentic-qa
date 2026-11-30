import { expect, type Locator, type Page } from '@playwright/test';

// Shared behavior for every page object: navigation, URL checks and common text reads.
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  async open(route: string): Promise<void> {
    await this.page.goto(route);
  }

  async expectPath(pattern: RegExp): Promise<void> {
    await expect(this.page).toHaveURL(pattern);
  }

  bodyText(): Promise<string> {
    return this.page.locator('body').innerText();
  }

  text(value: string | RegExp): Locator {
    return this.page.getByText(value);
  }

  // Whole-text match, for short labels that also appear inside longer sentences.
  exactText(value: string): Locator {
    return this.page.getByText(value, { exact: true });
  }

  alerts(): Locator {
    return this.page.getByRole('alert');
  }

  roleLabels(): Locator {
    return this.page.getByText(/^Role$/i);
  }

  adminOnlyControls(): Locator {
    return this.page
      .getByRole('button', { name: /admin/i })
      .or(this.page.getByRole('link', { name: /admin/i }));
  }
}
