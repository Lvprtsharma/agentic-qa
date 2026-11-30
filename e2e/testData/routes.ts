// Page routes, relative to the base URL (env/config.ts adds the trailing slash).
export const ROUTES = {
  login: 'login',
  dashboard: 'dashboard',
  forgotPassword: 'forgot-password',
  accounts: 'accounts',
  transfer: 'transfer',
  profile: 'profile',
  testCases: 'test-cases',
} as const;

// URL patterns for toHaveURL checks.
export const URL_PATTERNS = {
  login: /\/bank\/login$/,
  dashboard: /\/bank\/dashboard$/,
  forgotPassword: /\/bank\/forgot-password$/,
  accounts: /\/bank\/accounts$/,
  transfer: /\/bank\/transfer$/,
  profile: /\/bank\/profile$/,
  testCases: /\/bank\/test-cases$/,
} as const;

// The only application request the demo makes.
export const API_ROUTES = {
  session: '/api/auth/get-session',
} as const;

// The ten links in the signed-in sidebar, observed for standard_user and admin_user.
export const NAV_HREFS = [
  '/bank/dashboard',
  '/bank/accounts',
  '/bank/transfer',
  '/bank/send-money',
  '/bank/bill-pay',
  '/bank/transactions',
  '/bank/apply-loan',
  '/bank/notifications',
  '/bank/profile',
  '/bank/test-cases',
] as const;
