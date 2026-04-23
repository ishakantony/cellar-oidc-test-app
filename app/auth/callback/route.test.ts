import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/app-config', () => ({
  readAppConfig: () => ({
    appBaseUrl: 'http://localhost:3001',
    callbackUrl: 'http://localhost:3001/auth/callback',
    discoveryUrl: 'http://localhost:3000/api/auth/.well-known/openid-configuration',
    clientId: 'oidc-dummy-app',
    clientSecret: 'client-secret',
    sessionSecret: 'session-secret',
  }),
}));

vi.mock('@/lib/callback', () => ({
  completeAuthorizationCodeFlow: vi.fn().mockResolvedValue({
    sub: 'user-123',
    email: 'oidc@example.com',
    name: 'OIDC Test User',
    accessToken: 'access-token',
  }),
}));

import { GET } from './route';

describe('GET /auth/callback', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('creates a local session and redirects to /protected', async () => {
    const response = await GET(
      new Request('http://localhost:3001/auth/callback?code=test-code&state=test-state', {
        headers: {
          cookie: 'oidc_dummy_state=test-state; oidc_dummy_verifier=test-verifier',
        },
      })
    );

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3001/protected');

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('oidc_dummy_session=');
    expect(setCookie).toContain('oidc_dummy_state=;');
    expect(setCookie).toContain('oidc_dummy_verifier=;');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=lax');
    expect(setCookie).toContain('Path=/');
  });

  it('returns 400 when code is missing', async () => {
    const response = await GET(
      new Request('http://localhost:3001/auth/callback?state=test-state', {
        headers: {
          cookie: 'oidc_dummy_state=test-state; oidc_dummy_verifier=test-verifier',
        },
      })
    );

    expect(response.status).toBe(400);
    expect(await response.text()).toBe('Missing code');

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('oidc_dummy_state=;');
    expect(setCookie).toContain('oidc_dummy_verifier=;');
  });

  it('redirects to / when error param is present', async () => {
    const response = await GET(
      new Request('http://localhost:3001/auth/callback?error=access_denied', {
        headers: {
          cookie: 'oidc_dummy_state=test-state; oidc_dummy_verifier=test-verifier',
        },
      })
    );

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3001/');

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('oidc_dummy_state=;');
    expect(setCookie).toContain('oidc_dummy_verifier=;');
  });

  it('redirects to / when completeAuthorizationCodeFlow throws', async () => {
    const { completeAuthorizationCodeFlow } = await import('@/lib/callback');
    vi.mocked(completeAuthorizationCodeFlow).mockRejectedValueOnce(
      new Error('token exchange failed')
    );

    const response = await GET(
      new Request('http://localhost:3001/auth/callback?code=test-code&state=test-state', {
        headers: {
          cookie: 'oidc_dummy_state=test-state; oidc_dummy_verifier=test-verifier',
        },
      })
    );

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://localhost:3001/');

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('oidc_dummy_state=;');
    expect(setCookie).toContain('oidc_dummy_verifier=;');
  });
});
