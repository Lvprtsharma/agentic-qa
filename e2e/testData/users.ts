import { env } from '../env/config';

// Published test users only (Test credentials panel on the SecureBank login page).
// standard_user can be overridden through env (STANDARD_USERNAME, STANDARD_PASSWORD).
export const USERS = {
  standard: {
    username: env.users.standard.username,
    password: env.users.standard.password,
    displayName: 'Alex',
  },
  locked: {
    username: 'locked_user',
    password: 'bank_sauce',
  },
} as const;
