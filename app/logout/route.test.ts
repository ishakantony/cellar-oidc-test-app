import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/app-config', () => ({
  readAppConfig: () => ({
    appBaseUrl: 'https://cellaroidctest.ishak.stream',
    callbackUrl: 'https://cellaroidctest.ishak.stream/auth/callback',
    discoveryUrl: 'https://cellar.ishak.stream/api/auth/.well-known/openid-configuration',
    clientId: 'oidc-dummy-app',
    clientSecret: 'client-secret',
    sessionSecret: 'session-secret',
  }),
}));

import { GET } from './route';

describe('GET /logout', () => {
  it('redirects to the configured public app URL and clears the session cookie', async () => {
    const response = await GET();

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://cellaroidctest.ishak.stream/');

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('oidc_dummy_session=;');
    expect(setCookie).toContain('Secure');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=lax');
    expect(setCookie).toContain('Path=/');
  });
});
