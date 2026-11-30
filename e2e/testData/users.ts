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
  frozen: {
    username: 'frozen_user',
    password: 'bank_sauce',
    displayName: 'Jordan',
  },
  admin: {
    username: 'admin_user',
    password: 'admin_sauce',
    displayName: 'Admin',
  },
  overdraft: {
    username: 'overdraft_user',
    password: 'bank_sauce',
    displayName: 'Casey',
  },
} as const;
