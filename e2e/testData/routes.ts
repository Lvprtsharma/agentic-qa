// Page routes, relative to the base URL (env/config.ts adds the trailing slash).
export const ROUTES = {
  login: 'login',
  dashboard: 'dashboard',
  forgotPassword: 'forgot-password',
} as const;

// URL patterns for toHaveURL checks.
export const URL_PATTERNS = {
  login: /\/bank\/login$/,
  dashboard: /\/bank\/dashboard$/,
  forgotPassword: /\/bank\/forgot-password$/,
} as const;
