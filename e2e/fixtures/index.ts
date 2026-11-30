import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { DashboardPage } from '../pages/DashboardPage';
import { AccountsPage } from '../pages/AccountsPage';
import { TransferPage } from '../pages/TransferPage';
import { ProfilePage } from '../pages/ProfilePage';
import { TestCasesPage } from '../pages/TestCasesPage';
import { BankStateApi } from '../api/BankStateApi';

type Fixtures = {
  loginPage: LoginPage;
  forgotPasswordPage: ForgotPasswordPage;
  dashboardPage: DashboardPage;
  accountsPage: AccountsPage;
  transferPage: TransferPage;
  profilePage: ProfilePage;
  testCasesPage: TestCasesPage;
  bankState: BankStateApi;
};

// Specs import `test` and `expect` from here, never from @playwright/test.
export const test = base.extend<Fixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  forgotPasswordPage: async ({ page }, use) => {
    await use(new ForgotPasswordPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  accountsPage: async ({ page }, use) => {
    await use(new AccountsPage(page));
  },
  transferPage: async ({ page }, use) => {
    await use(new TransferPage(page));
  },
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
  testCasesPage: async ({ page }, use) => {
    await use(new TestCasesPage(page));
  },
  bankState: async ({ page }, use) => {
    await use(new BankStateApi(page));
  },
});

export { expect };
