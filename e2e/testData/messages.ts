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
