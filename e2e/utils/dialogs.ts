import { type Page } from '@playwright/test';

// Records the message of any dialog the page opens and dismisses it, so a security check can
// assert that no dialog appeared. Tests never open dialogs on purpose.
export function recordDialogs(page: Page): string[] {
  const messages: string[] = [];
  page.on('dialog', (dialog) => {
    messages.push(dialog.message());
    void dialog.dismiss();
  });
  return messages;
}
