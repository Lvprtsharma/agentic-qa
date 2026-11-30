import { type Page } from '@playwright/test';

export const BANK_STATE_KEY = 'bank-app-v4';

// Reads the client-side bank store and browser storage. The app keeps all its data in
// localStorage, so these reads replace API calls for client-side rules.
export class BankStateApi {
  constructor(private readonly page: Page) {}

  isSeeded(): Promise<boolean> {
    return this.page.evaluate((key) => localStorage.getItem(key) !== null, BANK_STATE_KEY);
  }

  // The parsed bank store, or null when the app has not seeded it yet.
  snapshot(): Promise<unknown> {
    return this.page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as unknown) : null;
    }, BANK_STATE_KEY);
  }

  localStorageKeys(): Promise<string[]> {
    return this.page.evaluate(() => Object.keys(localStorage).sort());
  }

  currentUsername(): Promise<string | null> {
    return this.page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { state?: { currentUsername?: string | null } };
      return parsed.state?.currentUsername ?? null;
    }, BANK_STATE_KEY);
  }

  sessionStorageKeys(): Promise<string[]> {
    return this.page.evaluate(() => Object.keys(sessionStorage).sort());
  }

  clearStorage(): Promise<void> {
    return this.page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
  }

  private async stateRecord(): Promise<Record<string, unknown>> {
    const snapshot = await this.snapshot();
    if (!snapshot || typeof snapshot !== 'object') return {};
    return ((snapshot as { state?: unknown }).state ?? {}) as Record<string, unknown>;
  }

  stateKeys(): Promise<string[]> {
    return this.stateRecord().then((state) => Object.keys(state).sort());
  }

  userRole(username: string): Promise<string | null> {
    return this.stateRecord().then((state) => {
      const users = state.users as Record<string, { role?: string }> | undefined;
      return users?.[username]?.role ?? null;
    });
  }

  setUserRole(username: string, role: string): Promise<void> {
    return this.page.evaluate(
      ({ key, user, value }) => {
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          state?: { users?: Record<string, { role?: string }> };
        };
        const target = parsed.state?.users?.[user];
        if (target) {
          target.role = value;
          localStorage.setItem(key, JSON.stringify(parsed));
        }
      },
      { key: BANK_STATE_KEY, user: username, value: role },
    );
  }

  accountBalance(username: string, accountName: string): Promise<number | null> {
    return this.stateRecord().then((state) => {
      const accountsByUser = state.accounts as
        | Record<string, Array<{ name: string; balance: number }>>
        | undefined;
      const accounts = accountsByUser?.[username] ?? [];
      return accounts.find((account) => account.name === accountName)?.balance ?? null;
    });
  }

  lastTransferResult(): Promise<unknown> {
    return this.stateRecord().then((state) => state.lastTransferResult ?? null);
  }

  // Paths in localStorage and sessionStorage (JSON parsed) whose string value contains `secret`.
  // Returns paths only, never values.
  storagePathsContaining(secret: string): Promise<string[]> {
    return this.page.evaluate((needle) => {
      const hits: string[] = [];
      const walk = (value: unknown, path: string): void => {
        if (typeof value === 'string') {
          if (value.includes(needle)) hits.push(path);
        } else if (value && typeof value === 'object') {
          for (const [key, child] of Object.entries(value as Record<string, unknown>)) walk(child, `${path}.${key}`);
        }
      };
      const scan = (storage: Storage, name: string): void => {
        for (let index = 0; index < storage.length; index += 1) {
          const key = storage.key(index);
          if (key === null) continue;
          const raw = storage.getItem(key) ?? '';
          let parsed: unknown = raw;
          try {
            parsed = JSON.parse(raw);
          } catch {
            parsed = raw;
          }
          walk(parsed, `${name}[${key}]`);
        }
      };
      scan(localStorage, 'localStorage');
      scan(sessionStorage, 'sessionStorage');
      return hits.sort();
    }, secret);
  }

  async cookiesContain(secret: string): Promise<boolean> {
    const cookies = await this.page.context().cookies();
    return cookies.some((cookie) => cookie.value.includes(secret) || decodeURIComponent(cookie.value).includes(secret));
  }
}
