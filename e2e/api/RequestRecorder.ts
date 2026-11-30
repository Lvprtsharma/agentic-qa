import type { Page, Request } from '@playwright/test';
import { env } from '../env/config';

export type ApiCall = {
  method: string;
  path: string;
  status: number | null;
};

// Records application API traffic while a UI test runs. SecureBank's only application
// request is GET /api/auth/get-session; Next.js asset and prefetch traffic is excluded.
export class RequestRecorder {
  private readonly entries: Array<{ request: Request; call: ApiCall }> = [];

  constructor(page: Page) {
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.origin !== env.origin || !url.pathname.startsWith('/api/')) return;
      this.entries.push({
        request,
        call: { method: request.method(), path: url.pathname, status: null },
      });
    });

    page.on('response', (response) => {
      const entry = this.entries.find((item) => item.request === response.request());
      if (entry) entry.call.status = response.status();
    });
  }

  calls(): ApiCall[] {
    return this.entries.map(({ call }) => ({ ...call }));
  }
}
