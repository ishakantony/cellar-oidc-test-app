import { afterEach, describe, expect, it, vi } from 'vitest';

const { appConfig } = vi.hoisted(() => ({
  appConfig: {
    appBaseUrl: 'http://localhost:3001',
    callbackUrl: 'http://localhost:3001/auth/callback',
    discoveryUrl: 'http://localhost:3000/api/auth/.well-known/openid-configuration',
    clientId: 'oidc-dummy-app',
    clientSecret: 'client-secret',
    sessionSecret: 'session-secret',
  },
}));

vi.mock('@/lib/app-config', () => ({
  readAppConfig: () => appConfig,
}));

vi.mock('@/lib/oidc', () => ({
  createAuthorizationCodeClient: () => ({
    authorizeURL:
      () => 'http://localhost:3000/api/auth/oauth2/authorize?client_id=oidc-dummy-app',
  }),
  createPkcePair: () => ({
    verifier: 'test-verifier',
    challenge: 'test-challenge',
  }),
  createRandomValue: () => 'test-state',
  fetchDiscovery: vi.fn().mockResolvedValue({
    authorization_endpoint: 'http://localhost:3000/api/auth/oauth2/authorize',
    token_endpoint: 'http://localhost:3000/api/auth/oauth2/token',
    userinfo_endpoint: 'http://localhost:3000/api/auth/oauth2/userinfo',
  }),
}));

import { GET } from './route';

describe('GET /login', () => {
  afterEach(() => {
    appConfig.appBaseUrl = 'http://localhost:3001';
    appConfig.callbackUrl = 'http://localhost:3001/auth/callback';
    vi.clearAllMocks();
  });

  it('redirects to Cellar and stores transient state cookies', async () => {
    const response = await GET(new Request('http://localhost:3001/login'));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toContain(
      'http://localhost:3000/api/auth/oauth2/authorize'
    );

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('oidc_dummy_state=test-state');
    expect(setCookie).toContain('oidc_dummy_verifier=test-verifier');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=lax');
    expect(setCookie).toContain('Path=/');
  });

  it('sets secure transient cookies from the configured public app URL', async () => {
    appConfig.appBaseUrl = 'https://cellaroidctest.ishak.stream';
    appConfig.callbackUrl = 'https://cellaroidctest.ishak.stream/auth/callback';

    const response = await GET();

    const setCookie = response.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('Secure');
  });
});
