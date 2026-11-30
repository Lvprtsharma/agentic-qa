// Single source of truth for environment settings. Tests read `env`, never process.env directly.
import 'dotenv/config';

function read(name: string, fallback: string): string {
  const value = process.env[name]?.trim();
  return value ? value : fallback;
}

const rawBaseUrl = read('BASE_URL', 'https://qaplayground.com/bank/');

export const env = {
  name: read('E2E_ENV', 'public-demo'),
  baseUrl: rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`,
  origin: new URL(rawBaseUrl).origin,
  isCi: Boolean(process.env.CI),
  users: {
    standard: {
      username: read('STANDARD_USERNAME', 'standard_user'),
      password: read('STANDARD_PASSWORD', 'bank_sauce'),
    },
  },
} as const;
