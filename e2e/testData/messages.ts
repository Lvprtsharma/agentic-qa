// Texts observed in the app (doc/jira-sb-3-app-mapping.md, doc/jira-sb-3-verification-2026-11-29-1257.md).
export const MESSAGES = {
  incorrectCredentials: 'The username or password you entered is incorrect.',
  usernameRequired: 'Please enter your username.',
  passwordRequired: 'Please enter your password.',
  accountSuspended: 'Your account has been suspended. Please contact support.',
} as const;

export const LOGIN_TEXT = {
  title: 'SecureBank',
  subtitle: 'Sign in to your account',
  usernamePlaceholder: 'Enter username',
  passwordPlaceholder: 'Enter password',
  submit: 'Sign In',
  forgotPassword: 'Forgot password?',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
} as const;

export const FORGOT_PASSWORD_TEXT = {
  subtitle: 'Reset your password',
  emailLabel: 'Email address',
  submit: 'Send Reset Link',
  backToSignIn: 'Back to Sign In',
} as const;

export const DASHBOARD_TEXT = {
  welcome: (displayName: string): string => `Welcome back, ${displayName}`,
} as const;

// Texts observed for Jira SB-4 (doc/jira-sb-4-app-mapping.md and the verification report).
export const SB4_TEXT = {
  frozenBannerTitle: 'Account Frozen:',
  frozenBannerMessage:
    'Money movement actions are disabled while your account is frozen. Please contact support.',
  frozenQuickActionsNotice: 'Actions disabled — your account is frozen. Contact support to unfreeze.',
  transferFrozenBanner: 'Transfers are disabled while your account is frozen.',
  adminProfile: {
    username: 'admin_user',
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@securebank.example.com',
    phone: '(415) 555-0001',
    address: '1 SecureBank Plaza, San Francisco, CA 94111',
  },
  overdraft: {
    checkingAccountName: 'Everyday Checking',
    checkingMaskedNumber: '****4321',
    checkingName: 'Everyday Checking ****4321',
    checkingType: 'Checking',
    checkingBalance: '-$342.18',
    checkingStatus: 'Overdrawn',
    checkingStateBalance: -342.18,
    savingsAccountName: 'Emergency Savings',
    savingsMaskedNumber: '****8765',
    savingsName: 'Emergency Savings ****8765',
    savingsBalance: '$1,250.00',
    savingsStatus: 'Active',
    netWorth: '$907.82',
    feeDescription: 'Overdraft Fee',
    feeAmount: '-$35.00',
  },
} as const;
