import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import {
  DASHBOARD_TEXT,
  MESSAGES,
  SB4_TEXT,
  URL_PATTERNS,
  USERS,
} from '../../../testData';

// Jira SB-4 Overdraft account scenarios.

test.describe('SB-4 Overdraft account', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-4-OVERDRAFT-001 [POS] Overdraft user can sign in without an access banner',
    { tag: ['@smoke', '@overdraft-account', '@SB-4'] },
    async ({ page, loginPage, dashboardPage }) => {
      await loginPage.goto();

      await loginPage.signIn(USERS.overdraft.username, USERS.overdraft.password);

      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect(dashboardPage.welcomeMessage).toHaveText(
        DASHBOARD_TEXT.welcome(USERS.overdraft.displayName),
      );
      await expect(dashboardPage.sidebarUserInfo).toContainText(USERS.overdraft.username);
      await expect(dashboardPage.frozenBanner).toHaveCount(0);
      await expect(dashboardPage.exactText(MESSAGES.accountSuspended)).toHaveCount(0);
    },
  );

  test(
    'SB-4-OVERDRAFT-002 [EDGE] Overdrawn account shows a negative balance and Overdrawn status',
    { tag: ['@sanity', '@overdraft-account', '@SB-4'] },
    async ({ loginPage, dashboardPage, accountsPage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.overdraft.username, USERS.overdraft.password);

      await dashboardPage.openAccounts();

      const checking = accountsPage.accountRow(SB4_TEXT.overdraft.checkingAccountName);
      await expect(checking).toContainText(SB4_TEXT.overdraft.checkingMaskedNumber);
      await expect(checking).toContainText(SB4_TEXT.overdraft.checkingType);
      await expect(checking).toContainText(SB4_TEXT.overdraft.checkingBalance);
      await expect(checking).toContainText(SB4_TEXT.overdraft.checkingStatus);
      const savings = accountsPage.accountRow(SB4_TEXT.overdraft.savingsAccountName);
      await expect(savings).toContainText(SB4_TEXT.overdraft.savingsMaskedNumber);
      await expect(savings).toContainText(SB4_TEXT.overdraft.savingsBalance);
      await expect(savings).toContainText(SB4_TEXT.overdraft.savingsStatus);
    },
  );

  test(
    'SB-4-OVERDRAFT-003 [EDGE] Overdraft dashboard shows the net worth and the overdraft fee',
    { tag: ['@feature', '@overdraft-account', '@SB-4'] },
    async ({ loginPage, dashboardPage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.overdraft.username, USERS.overdraft.password);

      await expect(dashboardPage.netWorthLabel).toHaveText('Total Net Worth');
      await expect(dashboardPage.netWorthValue).toHaveText(SB4_TEXT.overdraft.netWorth);
      const fee = dashboardPage.recentTransaction(SB4_TEXT.overdraft.feeDescription);
      await expect(fee).toContainText(SB4_TEXT.overdraft.feeDescription);
      await expect(fee).toContainText(SB4_TEXT.overdraft.feeAmount);
    },
  );

  test(
    'SB-4-OVERDRAFT-004 [NEG] Overdrawn status does not block opening the accounts page',
    { tag: ['@feature', '@overdraft-account', '@SB-4'] },
    async ({ page, loginPage, dashboardPage, accountsPage }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.overdraft.username, USERS.overdraft.password);

      await dashboardPage.openAccounts();

      await expect(page).toHaveURL(URL_PATTERNS.accounts);
      await expect(accountsPage.rows).toHaveCount(2);
      await expect(accountsPage.accountRow(SB4_TEXT.overdraft.checkingAccountName)).toBeVisible();
      await expect(accountsPage.accountRow(SB4_TEXT.overdraft.savingsAccountName)).toBeVisible();
      await expect(accountsPage.alerts().filter({ hasText: /\S/ })).toHaveCount(0);
      await expect(dashboardPage.frozenBanner).toHaveCount(0);
    },
  );

  test(
    'SB-4-OVERDRAFT-005 [SEC] Viewing an overdrawn account does not change its balance',
    { tag: ['@feature', '@overdraft-account', '@security', '@SB-4'] },
    async ({ loginPage, dashboardPage, accountsPage, bankState }) => {
      await loginPage.goto();
      await loginPage.signIn(USERS.overdraft.username, USERS.overdraft.password);
      const before = await bankState.accountBalance(
        USERS.overdraft.username,
        SB4_TEXT.overdraft.checkingAccountName,
      );

      await dashboardPage.openAccounts();

      const after = await bankState.accountBalance(
        USERS.overdraft.username,
        SB4_TEXT.overdraft.checkingAccountName,
      );
      expect(before).toBe(SB4_TEXT.overdraft.checkingStateBalance);
      expect(after).toBe(before);
      const checking = accountsPage.accountRow(SB4_TEXT.overdraft.checkingAccountName);
      await expect(checking).toContainText(SB4_TEXT.overdraft.checkingType);
      await expect(checking).toContainText(SB4_TEXT.overdraft.checkingBalance);
      await expect(checking).toContainText(SB4_TEXT.overdraft.checkingStatus);
    },
  );
});
