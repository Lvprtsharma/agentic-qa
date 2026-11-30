import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import { FORGOT_PASSWORD_TEXT, URL_PATTERNS } from '../../../testData';

// Jira SB-3, AC6 Forgot Password navigation. Scenarios: doc/jira-sb-3-test-scenarios.md.
// The reset form itself is out of scope for SB-3 (assumption A7).

test.describe('SB-3 Forgot password navigation, signed out', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-3-FORGOT-001 [POS] Forgot password link opens the reset password page',
    { tag: ['@smoke', '@forgot-password', '@SB-3'] },
    async ({ page, loginPage, forgotPasswordPage }) => {
      await loginPage.goto();

      await loginPage.openForgotPassword();

      await expect(page).toHaveURL(URL_PATTERNS.forgotPassword);
      await expect(forgotPasswordPage.exactText(FORGOT_PASSWORD_TEXT.subtitle)).toBeVisible();
      await expect(forgotPasswordPage.emailInput).toBeVisible();
      await expect(forgotPasswordPage.emailInput).toHaveAccessibleName(FORGOT_PASSWORD_TEXT.emailLabel);
      await expect(forgotPasswordPage.submit).toHaveText(FORGOT_PASSWORD_TEXT.submit);
    },
  );

  test(
    'SB-3-FORGOT-002 [POS] Back to Sign In returns from the reset page to the login page',
    { tag: ['@feature', '@forgot-password', '@SB-3'] },
    async ({ page, loginPage, forgotPasswordPage }) => {
      await forgotPasswordPage.goto();

      await forgotPasswordPage.backToLogin();

      await expect(page).toHaveURL(URL_PATTERNS.login);
      await expect(loginPage.submit).toBeVisible();
    },
  );
});
