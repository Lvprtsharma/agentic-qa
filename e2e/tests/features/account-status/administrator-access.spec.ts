import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import { API_ROUTES, DASHBOARD_TEXT, NAV_HREFS, SB4_TEXT, URL_PATTERNS, USERS } from '../../../testData';
import { RequestRecorder } from '../../../api/RequestRecorder';

// Jira SB-4 Administrator access scenarios.

test.describe('SB-4 Administrator access', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-4-ADMIN-001 [POS] Admin user can sign in with the published admin credentials',
    { tag: ['@smoke', '@administrator-access', '@SB-4'] },
    async ({ page, loginPage, dashboardPage }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.admin.username, USERS.admin.password);

      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect(dashboardPage.welcomeMessage).toHaveText(
        DASHBOARD_TEXT.welcome(USERS.admin.displayName),
      );
      await expect(dashboardPage.sidebarUserInfo).toContainText(USERS.admin.username);
    },
  );

  test(
    'SB-4-ADMIN-002 [EDGE] Admin profile shows the published admin personal information',
    { tag: ['@feature', '@administrator-access', '@SB-4'] },
    async ({ loginPage, dashboardPage, profilePage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.admin.username, USERS.admin.password);

      await dashboardPage.openProfile();

      await expect(profilePage.username).toHaveText(SB4_TEXT.adminProfile.username);
      await expect(profilePage.firstName).toHaveText(SB4_TEXT.adminProfile.firstName);
      await expect(profilePage.lastName).toHaveText(SB4_TEXT.adminProfile.lastName);
      await expect(profilePage.email).toHaveText(SB4_TEXT.adminProfile.email);
      await expect(profilePage.phone).toHaveText(SB4_TEXT.adminProfile.phone);
      await expect(profilePage.address).toHaveText(SB4_TEXT.adminProfile.address);
    },
  );

  test(
    'SB-4-ADMIN-003 [SEC] Admin role exists in client state but no role is displayed in the UI',
    { tag: ['@sanity', '@administrator-access', '@security', '@SB-4'] },
    async ({ loginPage, dashboardPage, profilePage, testCasesPage, bankState }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.admin.username, USERS.admin.password);

      expect(await bankState.userRole(USERS.admin.username)).toBe('admin');
      await expect(dashboardPage.roleLabels()).toHaveCount(0);
      await expect(dashboardPage.adminOnlyControls()).toHaveCount(0);

      await dashboardPage.openProfile();
      await expect(profilePage.roleLabels()).toHaveCount(0);
      await expect(profilePage.adminOnlyControls()).toHaveCount(0);

      await dashboardPage.openTestCases();
      await expect(testCasesPage.roleLabels()).toHaveCount(0);
      await expect(testCasesPage.adminOnlyControls()).toHaveCount(0);
    },
  );

  test(
    'SB-4-ADMIN-004 [EDGE] Admin navigation matches the standard user navigation',
    { tag: ['@feature', '@administrator-access', '@SB-4'] },
    async ({ loginPage, dashboardPage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.admin.username, USERS.admin.password);

      await expect(dashboardPage.sidebarLinks).toHaveCount(10);
      expect(await dashboardPage.navHrefs()).toEqual([...NAV_HREFS]);
    },
  );

  test(
    'SB-4-ADMIN-005 [SEC] Signed-in admin makes no privileged server request',
    { tag: ['@feature', '@administrator-access', '@security', '@SB-4'] },
    async ({ page, loginPage, dashboardPage, profilePage, testCasesPage }) => {
      const recorder = new RequestRecorder(page);
      await loginPage.goto();
      await loginPage.signIn(USERS.admin.username, USERS.admin.password);
      await expect(page).toHaveURL(URL_PATTERNS.dashboard);

      await dashboardPage.openProfile();
      await expect(profilePage.container).toBeVisible();
      await dashboardPage.openTestCases();
      await expect(testCasesPage.container).toBeVisible();

      expect(recorder.calls().map(({ method, path }) => ({ method, path }))).toEqual([
        { method: 'GET', path: API_ROUTES.session },
      ]);
    },
  );
});
