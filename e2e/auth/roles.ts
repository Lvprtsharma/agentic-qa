import path from 'path';

// Session files written by auth.setup.ts and read by the `ui` and `seed` projects.
const AUTH_DIR = path.join(__dirname, '..', '.auth');

export const STORAGE_STATE = {
  standard: path.join(AUTH_DIR, 'standard.json'),
} as const;

// For tests that must start signed out: a context with no cookies and no localStorage.
export const EMPTY_STORAGE_STATE: { cookies: never[]; origins: never[] } = {
  cookies: [],
  origins: [],
};
