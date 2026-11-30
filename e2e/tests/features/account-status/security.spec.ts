import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import {
  API_ROUTES,
  DASHBOARD_TEXT,
  LOGIN_INPUTS,
  MESSAGES,
  NAV_HREFS,
  SB4_TEXT,
  URL_PATTERNS,
  USERS,
} from '../../../testData';
import { RequestRecorder } from '../../../api/RequestRecorder';

// Jira SB-4 security scenarios with @security as the module tag.

test.describe('SB-4 Account status security', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-4-SEC-001 [SEC] Account status is checked in the browser before any application request',
    { tag: ['@sanity', '@security', '@SB-4'] },
    async ({ page, loginPage, dashboardPage }) => {
      const recorder = new RequestRecorder(page);
      const users = [USERS.locked, USERS.frozen, USERS.admin, USERS.overdraft];
      await loginPage.goto();

      for (const user of users) {
        await loginPage.signIn(user.username, user.password);
        if (user !== USERS.locked) {
          await expect(page).toHaveURL(URL_PATTERNS.dashboard);
          await dashboardPage.logout();
          await expect(page).toHaveURL(URL_PATTERNS.login);
        }
      }

      const calls = recorder.calls();
      expect(calls.length).toBeGreaterThan(0);
      expect(
        calls.filter(
          (call) => call.method !== 'GET' || call.path !== API_ROUTES.session,
        ),
      ).toEqual([]);
    },
  );

  test(
    'SB-4-SEC-002 [SEC] Published account status labels do not grant extra access by URL',
    { tag: ['@sanity', '@security', '@SB-4'] },
    async ({ page, loginPage, dashboardPage, accountsPage, bankState }) => {
      await loginPage.goto();
      await accountsPage.visit();

      await expect(page).toHaveURL(URL_PATTERNS.login);
      await expect(accountsPage.table).toHaveCount(0);
      expect(await bankState.currentUsername()).toBeNull();

      await loginPage.signIn(USERS.frozen.username, USERS.frozen.password);
      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await dashboardPage.openAccounts();

      await expect(page).toHaveURL(URL_PATTERNS.accounts);
      await expect(accountsPage.rows).toHaveCount(2);
      await expect(dashboardPage.frozenBanner).toBeVisible();
      await expect(
        accountsPage
          .alerts()
          .filter({ hasText: /\S/, hasNotText: SB4_TEXT.frozenBannerMessage }),
      ).toHaveCount(0);
    },
  );

  test(
    'SB-4-SEC-003 [SEC] Browser-held role field is not used as a server authorization claim',
    { tag: ['@feature', '@security', '@SB-4'] },
    async ({ page, loginPage, dashboardPage, bankState }) => {
      const recorder = new RequestRecorder(page);
      await loginPage.goto();
      await loginPage.signIn(USERS.admin.username, USERS.admin.password);
      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect.poll(() => bankState.currentUsername()).toBe(USERS.admin.username);
      expect(await bankState.userRole(USERS.admin.username)).toBe('admin');

      await bankState.setUserRole(USERS.admin.username, 'user');
      await page.reload();

      expect(await bankState.userRole(USERS.admin.username)).toBe('user');
      await expect(dashboardPage.welcomeMessage).toHaveText(
        DASHBOARD_TEXT.welcome(USERS.admin.displayName),
      );
      expect(await dashboardPage.navHrefs()).toEqual([...NAV_HREFS]);
      expect(
        recorder.calls().filter((call) => call.path !== API_ROUTES.session || call.method !== 'GET'),
      ).toEqual([]);
    },
  );

  test(
    'SB-4-SEC-004 [SEC] A failed locked-account sign-in does not disclose which credential was wrong',
    { tag: ['@feature', '@security', '@SB-4'] },
    async ({ page, loginPage }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.locked.username, LOGIN_INPUTS.wrongPassword);

      // qa-verify corrected this result; the generic credentials message is shown for either field.
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(loginPage.errorBanner).not.toContainText(MESSAGES.accountSuspended);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );
});
