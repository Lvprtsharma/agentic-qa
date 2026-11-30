import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import { LOGIN_INPUTS, LOGIN_TEXT, MESSAGES, ROUTES, URL_PATTERNS, USERS } from '../../../testData';
import { recordDialogs } from '../../../utils/dialogs';
import { changedPaths } from '../../../utils/stateDiff';

// Jira SB-3 security scenarios. Scenarios: doc/jira-sb-3-test-scenarios.md (Security).

test.describe('SB-3 Login security, signed out', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test(
    'SB-3-SEC-001 [SEC] Unknown username gets the same error as a wrong password, so usernames are not revealed',
    { tag: ['@sanity', '@login', '@security', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.goto();

      await loginPage.signIn(LOGIN_INPUTS.unknownUsername, USERS.standard.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-3-SEC-002 [SEC] Opening the dashboard while signed out redirects to the login page',
    { tag: ['@sanity', '@login', '@security', '@SB-3'] },
    async ({ page, dashboardPage, loginPage }) => {
      await dashboardPage.open(ROUTES.dashboard);

      await expect(page).toHaveURL(URL_PATTERNS.login);
      await expect(loginPage.exactText(LOGIN_TEXT.subtitle)).toBeVisible();
    },
  );

  test(
    'SB-3-SEC-003 [SEC] Markup in the username is not rendered as HTML and sign-in is rejected',
    { tag: ['@feature', '@login', '@security', '@SB-3'] },
    async ({ page, loginPage }) => {
      const dialogs = recordDialogs(page);
      await loginPage.goto();

      await loginPage.signIn(LOGIN_INPUTS.markupUsername, USERS.standard.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      expect(await loginPage.errorMessageHtml()).toBe(MESSAGES.incorrectCredentials);
      await expect(loginPage.boldElements).toHaveCount(0);
      await expect(loginPage.username).toHaveValue(LOGIN_INPUTS.markupUsername);
      expect(dialogs).toEqual([]);
    },
  );

  test(
    'SB-3-SEC-004 [SEC] SQL-style payload in the username does not sign in',
    { tag: ['@sanity', '@login', '@security', '@SB-3'] },
    async ({ page, loginPage, bankState }) => {
      await loginPage.goto();

      await loginPage.signIn(LOGIN_INPUTS.sqlPayload, LOGIN_INPUTS.sqlPayload);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(page).toHaveURL(URL_PATTERNS.login);
      expect(await bankState.currentUsername()).toBeNull();
    },
  );

  test(
    'SB-3-SEC-005 [SEC] Signing in does not store the entered password in the session state',
    { tag: ['@feature', '@login', '@security', '@SB-3'] },
    async ({ page, loginPage, dashboardPage, bankState }) => {
      // The seeded users entries hold the demo passwords in plain text. The user reviewed and
      // accepted this as demo design (doc/jira-sb-3-test-scenarios.md, SB-3-SEC-005), so the
      // check is that sign-in adds only currentUsername and writes the password nowhere new.

      // -- Step 1: Record the seeded store before sign-in --
      await loginPage.goto();
      await expect.poll(() => bankState.isSeeded()).toBe(true);
      const storeBefore = await bankState.snapshot();
      const keysBefore = await bankState.localStorageKeys();
      const passwordPathsBefore = await bankState.storagePathsContaining(USERS.standard.password);

      // -- Step 2: Sign in --
      await loginPage.signIn(USERS.standard.username, USERS.standard.password);
      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect(dashboardPage.welcomeMessage).toBeVisible();
      await expect.poll(() => bankState.currentUsername()).toBe(USERS.standard.username);

      // -- Step 3: Only currentUsername changed, and the password is nowhere new --
      expect(changedPaths(storeBefore, await bankState.snapshot())).toEqual(['state.currentUsername']);
      expect(await bankState.localStorageKeys()).toEqual(keysBefore);
      const passwordPathsAfter = await bankState.storagePathsContaining(USERS.standard.password);
      expect(passwordPathsAfter).toEqual(passwordPathsBefore);
      expect(passwordPathsAfter.filter((path) => path.startsWith('sessionStorage'))).toEqual([]);
      expect(await bankState.cookiesContain(USERS.standard.password)).toBe(false);
    },
  );
});
