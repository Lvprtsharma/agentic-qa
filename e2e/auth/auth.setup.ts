import { test as setup, expect } from '../fixtures';
import { STORAGE_STATE } from './roles';
import { USERS } from '../testData';

// Signs in once as standard_user and saves the session for the `ui` and `seed` projects.
setup('sign in as standard_user and save the session', async ({ page, loginPage, dashboardPage }) => {
  await loginPage.goto();
  await loginPage.signIn(USERS.standard.username, USERS.standard.password);
  await expect(dashboardPage.welcomeMessage).toBeVisible();
  await page.context().storageState({ path: STORAGE_STATE.standard });
});
