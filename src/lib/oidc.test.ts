import { describe, expect, it, vi } from 'vitest';

import {
  createAuthorizationCodeClient,
  createCodeChallenge,
  createRandomValue,
  createPkcePair,
  fetchDiscovery,
} from './oidc';

describe('oidc helpers', () => {
  it('derives the RFC7636 S256 challenge', () => {
    expect(createCodeChallenge('cellar-test-code-verifier-123456789')).toBe(
      'lLQSQ5RneMtjcj-h7cbXv1cqLh6VmQxyPvx1OW0TizA'
    );
  });

  it('createRandomValue produces a base64url string', () => {
    const value = createRandomValue();
    expect(value).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it('createPkcePair returns a verifier and a challenge', () => {
    const pair = createPkcePair();
    expect(typeof pair.verifier).toBe('string');
    expect(typeof pair.challenge).toBe('string');
    expect(pair.challenge).toBe(createCodeChallenge(pair.verifier));
  });

  it('fetchDiscovery returns parsed JSON on HTTP 200', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        authorization_endpoint: 'http://localhost:3000/auth',
        token_endpoint: 'http://localhost:3000/token',
        userinfo_endpoint: 'http://localhost:3000/userinfo',
      }),
    });

    const result = await fetchDiscovery(
      'http://localhost:3000/.well-known/openid-configuration',
      mockFetch
    );
    expect(result.authorization_endpoint).toBe('http://localhost:3000/auth');
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:3000/.well-known/openid-configuration',
      {
        method: 'GET',
        cache: 'no-store',
      }
    );
  });

  it('fetchDiscovery throws on non-2xx responses', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
    });

    await expect(
      fetchDiscovery('http://localhost:3000/.well-known/openid-configuration', mockFetch)
    ).rejects.toThrow('OIDC discovery failed with status 404');
  });

  it('createAuthorizationCodeClient builds an authorize URL from discovery metadata', () => {
    const client = createAuthorizationCodeClient(
      {
        appBaseUrl: 'http://localhost:3001',
        callbackUrl: 'http://localhost:3001/auth/callback',
        discoveryUrl: 'http://localhost:3000/api/auth/.well-known/openid-configuration',
        clientId: 'oidc-dummy-app',
        clientSecret: 'client-secret',
        sessionSecret: 'session-secret',
      },
      {
        authorization_endpoint: 'http://localhost:3000/api/auth/oauth2/authorize',
        token_endpoint: 'http://localhost:3000/api/auth/oauth2/token',
        userinfo_endpoint: 'http://localhost:3000/api/auth/oauth2/userinfo',
      }
    );

    const url = new URL(
      client.authorizeURL({
        redirect_uri: 'http://localhost:3001/auth/callback',
        scope: 'openid profile email',
        state: 'test-state',
        code_challenge: 'test-challenge',
        code_challenge_method: 'S256',
      })
    );

    expect(url.origin + url.pathname).toBe('http://localhost:3000/api/auth/oauth2/authorize');
    expect(url.searchParams.get('client_id')).toBe('oidc-dummy-app');
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:3001/auth/callback');
    expect(url.searchParams.get('scope')).toBe('openid profile email');
    expect(url.searchParams.get('state')).toBe('test-state');
    expect(url.searchParams.get('code_challenge')).toBe('test-challenge');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
  });
});
