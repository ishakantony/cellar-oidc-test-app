import { describe, expect, it } from 'vitest';

import { readAppConfig } from './app-config';

describe('readAppConfig', () => {
  it('derives the callback URL from the base URL', () => {
    const config = readAppConfig({
      DUMMY_APP_BASE_URL: 'http://localhost:3001',
      CELLAR_DISCOVERY_URL: 'http://localhost:3000/api/auth/.well-known/openid-configuration',
      OIDC_DUMMY_APP_CLIENT_ID: 'oidc-dummy-app',
      OIDC_DUMMY_APP_CLIENT_SECRET: 'top-secret',
      DUMMY_APP_SESSION_SECRET: 'session-secret',
    });

    expect(config.callbackUrl).toBe('http://localhost:3001/auth/callback');
    expect(config.clientId).toBe('oidc-dummy-app');
  });

  it('throws when a required env var is missing', () => {
    expect(() =>
      readAppConfig({
        DUMMY_APP_BASE_URL: 'http://localhost:3001',
      })
    ).toThrow('Missing required env var CELLAR_DISCOVERY_URL');
  });

  it('strips trailing slash from base URL to avoid double slash in callback URL', () => {
    const config = readAppConfig({
      DUMMY_APP_BASE_URL: 'http://localhost:3001/',
      CELLAR_DISCOVERY_URL: 'http://localhost:3000/api/auth/.well-known/openid-configuration',
      OIDC_DUMMY_APP_CLIENT_ID: 'oidc-dummy-app',
      OIDC_DUMMY_APP_CLIENT_SECRET: 'top-secret',
      DUMMY_APP_SESSION_SECRET: 'session-secret',
    });

    expect(config.callbackUrl).toBe('http://localhost:3001/auth/callback');
  });
});
