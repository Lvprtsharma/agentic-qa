import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import { DASHBOARD_TEXT, SB4_TEXT, URL_PATTERNS, USERS } from '../../../testData';

// Jira SB-4 Frozen account scenarios. SB-4-FROZEN-005 is dropped as a duplicate.

test.describe('SB-4 Frozen account', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-4-FROZEN-001 [POS] Frozen user can sign in and sees the account warning',
    { tag: ['@smoke', '@frozen-account', '@SB-4'] },
    async ({ page, loginPage, dashboardPage }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.frozen.username, USERS.frozen.password);

      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect(dashboardPage.welcomeMessage).toHaveText(
        DASHBOARD_TEXT.welcome(USERS.frozen.displayName),
      );
      await expect(dashboardPage.sidebarUserInfo).toContainText(USERS.frozen.username);
      await expect(dashboardPage.frozenBanner).toContainText(SB4_TEXT.frozenBannerTitle);
      await expect(dashboardPage.frozenBanner).toContainText(SB4_TEXT.frozenBannerMessage);
    },
  );

  test(
    'SB-4-FROZEN-002 [NEG] Quick actions are disabled for a frozen account',
    { tag: ['@sanity', '@frozen-account', '@SB-4'] },
    async ({ loginPage, dashboardPage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.frozen.username, USERS.frozen.password);

      await expect(dashboardPage.quickActionsNotice).toHaveText(SB4_TEXT.frozenQuickActionsNotice);
      await expect(dashboardPage.quickActionTransfer).toBeDisabled();
      await expect(dashboardPage.quickActionSendMoney).toBeDisabled();
      await expect(dashboardPage.quickActionBillPay).toBeDisabled();
      await expect(dashboardPage.quickActionApplyLoan).toBeDisabled();
      await expect(dashboardPage.quickActionTransactions).toBeDisabled();
    },
  );

  test(
    'SB-4-FROZEN-003 [EDGE] Frozen user can open the transfer route but sees a restriction banner',
    { tag: ['@sanity', '@frozen-account', '@SB-4'] },
    async ({ page, loginPage, dashboardPage, transferPage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.frozen.username, USERS.frozen.password);

      await dashboardPage.openTransfer();

      await expect(page).toHaveURL(URL_PATTERNS.transfer);
      await expect(transferPage.frozenBanner).toHaveText(SB4_TEXT.transferFrozenBanner);
      await expect(dashboardPage.frozenBanner).toBeVisible();
    },
  );

  test(
    'SB-4-FROZEN-004 [SEC] Frozen account cannot complete a transfer',
    { tag: ['@feature', '@frozen-account', '@security', '@SB-4'] },
    async ({ loginPage, dashboardPage, transferPage, bankState }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.frozen.username, USERS.frozen.password);
      await dashboardPage.openTransfer();

      await expect(transferPage.frozenBanner).toHaveText(SB4_TEXT.transferFrozenBanner);
      await expect(transferPage.formControls).toHaveCount(9);
      await expect(transferPage.disabledFormControls).toHaveCount(9);
      await expect(transferPage.reviewButton).toBeDisabled();
      expect(await bankState.lastTransferResult()).toBeNull();
    },
  );
});
