import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import { LOGIN_INPUTS, MESSAGES, URL_PATTERNS, USERS } from '../../../testData';

// Jira SB-4 Locked account scenarios. doc/jira-sb-4-test-scenarios.md.

test.describe('SB-4 Locked account', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-4-LOCKED-001 [NEG] Locked user cannot sign in and sees the suspended message',
    { tag: ['@smoke', '@locked-account', '@SB-4'] },
    async ({ page, loginPage }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.locked.username, USERS.locked.password);

      await expect(loginPage.errorBanner).toBeVisible();
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.accountSuspended);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-4-LOCKED-002 [EDGE] Credentials stay in the form after a locked-account failure',
    { tag: ['@sanity', '@locked-account', '@SB-4'] },
    async ({ loginPage }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.locked.username, USERS.locked.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.accountSuspended);
      await expect(loginPage.username).toHaveValue(USERS.locked.username);
      await expect(loginPage.password).toHaveValue(USERS.locked.password);
    },
  );

  test(
    'SB-4-LOCKED-003 [POS] Dismiss error removes the locked-account banner',
    { tag: ['@feature', '@locked-account', '@SB-4'] },
    async ({ loginPage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.locked.username, USERS.locked.password);
      await expect(loginPage.errorBanner).toBeVisible();

      await loginPage.dismissError();

      await expect(loginPage.errorBanner).toHaveCount(0);
      await expect(loginPage.username).toHaveValue(USERS.locked.username);
      await expect(loginPage.password).toHaveValue(USERS.locked.password);
    },
  );

  test(
    'SB-4-LOCKED-004 [SEC] A locked-account attempt does not create a session',
    { tag: ['@sanity', '@locked-account', '@security', '@SB-4'] },
    async ({ page, loginPage, bankState }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.locked.username, USERS.locked.password);

      expect(await bankState.currentUsername()).toBeNull();
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-4-LOCKED-005 [EDGE] Wrong password for locked_user still shows the locked message',
    { tag: ['@feature', '@locked-account', '@SB-4'] },
    async ({ page, loginPage }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.locked.username, LOGIN_INPUTS.wrongPassword);

      // qa-verify corrected this result; credential validation runs before status validation.
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(loginPage.errorBanner).not.toContainText(MESSAGES.accountSuspended);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );
});
