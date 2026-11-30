import { test, expect } from '../../../fixtures';
import { EMPTY_STORAGE_STATE } from '../../../auth/roles';
import {
  DASHBOARD_TEXT,
  LOGIN_INPUTS,
  LOGIN_TEXT,
  MESSAGES,
  ROUTES,
  URL_PATTERNS,
  USERS,
} from '../../../testData';

// Jira SB-3: Authenticate users using username and password.
// Scenarios: doc/jira-sb-3-test-scenarios.md. Strategy: doc/jira-sb-3-test-strategy.md.

test.describe('SB-3 Login, signed out', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE });

  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test(
    'SB-3-LOGIN-001 [POS] Login page shows the SecureBank sign-in form with username, password, Sign In and Forgot password link',
    { tag: ['@smoke', '@login', '@SB-3'] },
    async ({ loginPage }) => {
      await expect(loginPage.title).toHaveText(LOGIN_TEXT.title);
      await expect(loginPage.exactText(LOGIN_TEXT.subtitle)).toBeVisible();
      await expect(loginPage.username).toBeVisible();
      await expect(loginPage.username).toHaveAttribute('placeholder', LOGIN_TEXT.usernamePlaceholder);
      await expect(loginPage.password).toBeVisible();
      await expect(loginPage.password).toHaveAttribute('placeholder', LOGIN_TEXT.passwordPlaceholder);
      await expect(loginPage.submit).toHaveText(LOGIN_TEXT.submit);
      await expect(loginPage.forgotPasswordLink).toHaveText(LOGIN_TEXT.forgotPassword);
    },
  );

  test(
    'SB-3-LOGIN-002 [POS] Sign in with standard_user lands on the dashboard with the welcome message',
    { tag: ['@smoke', '@login', '@SB-3'] },
    async ({ page, loginPage, dashboardPage }) => {
      await loginPage.signIn(USERS.standard.username, USERS.standard.password);

      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect(dashboardPage.welcomeMessage).toHaveText(DASHBOARD_TEXT.welcome(USERS.standard.displayName));
      await expect(dashboardPage.sidebarUserInfo).toContainText(USERS.standard.username);
    },
  );

  test(
    'SB-3-LOGIN-003 [POS] Pressing Enter in the password field submits the sign-in form',
    { tag: ['@feature', '@login', '@SB-3'] },
    async ({ page, loginPage, dashboardPage }) => {
      await loginPage.signInWithEnter(USERS.standard.username, USERS.standard.password);

      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
      await expect(dashboardPage.welcomeMessage).toHaveText(DASHBOARD_TEXT.welcome(USERS.standard.displayName));
    },
  );

  test(
    'SB-3-LOGIN-005 [NEG] Sign in with a wrong password shows the incorrect-credentials error and stays on login',
    { tag: ['@smoke', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.signIn(USERS.standard.username, LOGIN_INPUTS.wrongPassword);

      await expect(loginPage.errorBanner).toBeVisible();
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-3-LOGIN-006 [NEG] Username in the wrong case is rejected as incorrect credentials',
    { tag: ['@sanity', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.signIn(LOGIN_INPUTS.wrongCaseUsername, USERS.standard.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-3-LOGIN-007 [EDGE] Username and password values are kept after a failed sign-in',
    { tag: ['@feature', '@login', '@SB-3'] },
    async ({ loginPage }) => {
      await loginPage.signIn(USERS.standard.username, LOGIN_INPUTS.wrongPassword);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(loginPage.username).toHaveValue(USERS.standard.username);
      await expect(loginPage.password).toHaveValue(LOGIN_INPUTS.wrongPassword);
    },
  );

  test(
    'SB-3-LOGIN-008 [NEG] Submitting with both fields empty shows the username-required message',
    { tag: ['@smoke', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.submitForm();

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.usernameRequired);
      await expect(loginPage.errorMessage).toHaveCount(1);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-3-LOGIN-009 [NEG] Submitting with only the username empty shows the username-required message',
    { tag: ['@sanity', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.signIn('', USERS.standard.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.usernameRequired);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-3-LOGIN-010 [NEG] Submitting with only the password empty shows the password-required message',
    { tag: ['@sanity', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.signIn(USERS.standard.username, '');

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.passwordRequired);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-3-LOGIN-011 [EDGE] Whitespace-only username is treated as empty',
    { tag: ['@feature', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      // Fresh page from beforeEach, so no banner is shown before this submit.
      await expect(loginPage.errorBanner).toHaveCount(0);

      await loginPage.signIn(LOGIN_INPUTS.whitespaceUsername, USERS.standard.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.usernameRequired);
      await expect(page).toHaveURL(URL_PATTERNS.login);
    },
  );

  test(
    'SB-3-LOGIN-012 [EDGE] Required-field message stays visible while typing and changes on the next submit',
    { tag: ['@feature', '@login', '@SB-3'] },
    async ({ loginPage }) => {
      // -- Step 1: Submit empty to show the username message --
      await loginPage.submitForm();
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.usernameRequired);

      // -- Step 2: Typing a username leaves the message in place --
      await loginPage.username.fill(USERS.standard.username);
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.usernameRequired);

      // -- Step 3: The next submit replaces it --
      await loginPage.submitForm();
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.passwordRequired);
    },
  );

  test(
    'SB-3-LOGIN-013 [POS] Dismiss error removes the login error banner',
    { tag: ['@feature', '@login', '@SB-3'] },
    async ({ loginPage }) => {
      await loginPage.signIn(USERS.standard.username, LOGIN_INPUTS.wrongPassword);
      await expect(loginPage.errorBanner).toBeVisible();

      await loginPage.dismissError();

      await expect(loginPage.errorBanner).toHaveCount(0);
      await expect(loginPage.username).toHaveValue(USERS.standard.username);
      await expect(loginPage.password).toHaveValue(LOGIN_INPUTS.wrongPassword);
    },
  );

  test(
    'SB-3-LOGIN-014 [POS] Password is masked by default',
    { tag: ['@sanity', '@login', '@SB-3'] },
    async ({ loginPage }) => {
      await expect(loginPage.password).toHaveAttribute('type', 'password');
      await expect(loginPage.passwordToggle).toHaveAccessibleName(LOGIN_TEXT.showPassword);
    },
  );

  test(
    'SB-3-LOGIN-015 [POS] Show password reveals the typed password and the toggle changes to Hide password',
    { tag: ['@sanity', '@login', '@SB-3'] },
    async ({ loginPage }) => {
      await loginPage.password.fill(USERS.standard.password);

      await loginPage.togglePasswordVisibility();

      await expect(loginPage.password).toHaveAttribute('type', 'text');
      await expect(loginPage.password).toHaveValue(USERS.standard.password);
      await expect(loginPage.passwordToggle).toHaveAccessibleName(LOGIN_TEXT.hidePassword);
    },
  );

  test(
    'SB-3-LOGIN-016 [POS] Hide password masks the password again and keeps the typed value',
    { tag: ['@sanity', '@login', '@SB-3'] },
    async ({ loginPage }) => {
      await loginPage.password.fill(USERS.standard.password);
      await loginPage.togglePasswordVisibility();
      await expect(loginPage.passwordToggle).toHaveAccessibleName(LOGIN_TEXT.hidePassword);

      await loginPage.togglePasswordVisibility();

      await expect(loginPage.password).toHaveAttribute('type', 'password');
      await expect(loginPage.passwordToggle).toHaveAccessibleName(LOGIN_TEXT.showPassword);
      await expect(loginPage.password).toHaveValue(USERS.standard.password);
    },
  );

  test(
    'SB-3-LOGIN-017 [NEG] Locked user cannot sign in',
    { tag: ['@sanity', '@login', '@security', '@SB-3'] },
    async ({ page, loginPage, bankState }) => {
      await loginPage.signIn(USERS.locked.username, USERS.locked.password);

      await expect(loginPage.errorBanner).toBeVisible();
      await expect(loginPage.errorMessage).toHaveText(MESSAGES.accountSuspended);
      await expect(page).toHaveURL(URL_PATTERNS.login);
      expect(await bankState.currentUsername()).toBeNull();
    },
  );

  test(
    'SB-3-LOGIN-018 [EDGE] Very long username is rejected without breaking the form',
    { tag: ['@feature', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.signIn(LOGIN_INPUTS.longUsername, USERS.standard.password);

      await expect(loginPage.errorMessage).toHaveText(MESSAGES.incorrectCredentials);
      await expect(page).toHaveURL(URL_PATTERNS.login);
      await expect(loginPage.username).toHaveValue(LOGIN_INPUTS.longUsername);
      await expect(loginPage.submit).toBeEnabled();
      expect(await loginPage.horizontalOverflow()).toEqual({ card: false, page: false });
    },
  );
});

test.describe('SB-3 Login, signed in', () => {
  test(
    'SB-3-LOGIN-004 [EDGE] Signed-in user opening the login page is redirected to the dashboard',
    { tag: ['@feature', '@login', '@SB-3'] },
    async ({ page, loginPage }) => {
      await loginPage.open(ROUTES.login);

      await expect(page).toHaveURL(URL_PATTERNS.dashboard);
    },
  );
});
