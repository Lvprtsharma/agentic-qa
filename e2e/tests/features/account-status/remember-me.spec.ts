import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import { DASHBOARD_TEXT, MESSAGES, URL_PATTERNS, USERS } from '../../../testData';

// Jira SB-4 Remember Me scenarios. doc/jira-sb-4-test-scenarios.md and doc/jira-sb-4-test-strategy.md.

test.describe('SB-4 Remember Me', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-4-REMEMBER-001 [POS] Remember me checkbox can be ticked before signing in',
    { tag: ['@sanity', '@remember-me', '@SB-4'] },
    async ({ loginPage }) => {
      await loginPage.goto();

      await loginPage.toggleRememberMe();

      await expect(loginPage.rememberMe).toHaveAttribute('aria-checked', 'true');
    },
  );

  test(
    'SB-4-REMEMBER-002 [POS] Sign in with Remember me ticked reaches the dashboard',
    { tag: ['@smoke', '@remember-me', '@SB-4'] },
    async ({ page, loginPage, dashboardPage }) => {
      await loginPage.goto();

      await loginPage.toggleRememberMe();
      await loginPage.signIn(USERS.standard.username, USERS.standard.password);

      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect(dashboardPage.welcomeMessage).toHaveText(
        DASHBOARD_TEXT.welcome(USERS.standard.displayName),
      );
      await expect(dashboardPage.sidebarUserInfo).toContainText(USERS.standard.username);
    },
  );

  test(
    'SB-4-REMEMBER-003 [EDGE] Remember me checkbox is unchecked after reopening the login page',
    { tag: ['@feature', '@remember-me', '@SB-4'] },
    async ({ loginPage, bankState }) => {
      await loginPage.goto();
      const localKeys = await bankState.localStorageKeys();
      const sessionKeys = await bankState.sessionStorageKeys();

      await loginPage.toggleRememberMe();
      await expect(loginPage.rememberMe).toHaveAttribute('aria-checked', 'true');
      await loginPage.goto();

      await expect(loginPage.rememberMe).toHaveAttribute('aria-checked', 'false');
      await expect(loginPage.username).toHaveValue('');
      expect(await bankState.localStorageKeys()).toEqual(localKeys);
      expect(await bankState.sessionStorageKeys()).toEqual(sessionKeys);
    },
  );

  test(
    'SB-4-REMEMBER-004 [EDGE] Username is not prefilled after logout when Remember me was ticked',
    { tag: ['@feature', '@remember-me', '@SB-4'] },
    async ({ page, loginPage, dashboardPage, bankState }) => {
      await loginPage.goto();
      await loginPage.toggleRememberMe();
      await loginPage.signIn(USERS.standard.username, USERS.standard.password);
      await expect(page).toHaveURL(URL_PATTERNS.dashboard);

      await dashboardPage.logout();

      await expect(page).toHaveURL(URL_PATTERNS.login);
      await expect(loginPage.username).toHaveValue('');
      await expect(loginPage.rememberMe).toHaveAttribute('aria-checked', 'false');
      expect(await bankState.currentUsername()).toBeNull();
    },
  );

  test(
    'SB-4-REMEMBER-005 [SEC] Ticking Remember me adds no preference key to browser storage',
    { tag: ['@sanity', '@remember-me', '@security', '@SB-4'] },
    async ({ loginPage, bankState }) => {
      await loginPage.goto();
      const localKeys = await bankState.localStorageKeys();
      const sessionKeys = await bankState.sessionStorageKeys();
      expect(localKeys).toEqual(['bank-app-v4']);
      expect(sessionKeys.filter((key) => /remember|session|auth/i.test(key))).toEqual([]);

      await loginPage.toggleRememberMe();

      expect(await bankState.localStorageKeys()).toEqual(localKeys);
      expect(await bankState.sessionStorageKeys()).toEqual(sessionKeys);
      const preferenceKeys = (await bankState.stateKeys()).filter((key) =>
        /remember|session|auth/i.test(key),
      );
      expect(preferenceKeys).toEqual([]);
    },
  );

  test(
    'SB-4-REMEMBER-006 [NEG] Remember me does not bypass a locked account',
    { tag: ['@feature', '@remember-me', '@SB-4'] },
    async ({ page, loginPage, bankState }) => {
      await loginPage.goto();
      await loginPage.toggleRememberMe();

      await loginPage.signIn(USERS.locked.username, USERS.locked.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.accountSuspended);
      await expect(page).toHaveURL(URL_PATTERNS.login);
      expect(await bankState.currentUsername()).toBeNull();
    },
  );
});
