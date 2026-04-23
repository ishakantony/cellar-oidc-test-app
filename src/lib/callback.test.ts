import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createAuthorizationCodeClientMock, fetchDiscoveryMock, oauthClientMock } = vi.hoisted(() => {
  const oauthClient = {
    authorizeURL: vi.fn(),
    getToken: vi.fn(),
  };

  return {
    createAuthorizationCodeClientMock: vi.fn(() => oauthClient),
    fetchDiscoveryMock: vi.fn(),
    oauthClientMock: oauthClient,
  };
});

vi.mock('./oidc', () => ({
  createAuthorizationCodeClient: createAuthorizationCodeClientMock,
  fetchDiscovery: fetchDiscoveryMock,
}));

import { completeAuthorizationCodeFlow } from './callback';

const config = {
  appBaseUrl: 'http://localhost:3001',
  callbackUrl: 'http://localhost:3001/auth/callback',
  discoveryUrl: 'http://localhost:3000/api/auth/.well-known/openid-configuration',
  clientId: 'oidc-dummy-app',
  clientSecret: 'client-secret',
  sessionSecret: 'session-secret',
};

const discovery = {
  authorization_endpoint: 'http://localhost:3000/api/auth/oauth2/authorize',
  token_endpoint: 'http://localhost:3000/api/auth/oauth2/token',
  userinfo_endpoint: 'http://localhost:3000/api/auth/oauth2/userinfo',
};

describe('completeAuthorizationCodeFlow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fetchDiscoveryMock.mockResolvedValue(discovery);
  });

  it('exchanges the code, fetches userinfo, and returns a local session', async () => {
    oauthClientMock.getToken.mockResolvedValueOnce({
      token: {
        access_token: 'access-token',
        id_token: 'id-token',
      },
    });

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          sub: 'user-123',
          email: 'oidc@example.com',
          name: 'OIDC Test User',
        }),
        { status: 200 }
      )
    );

    const session = await completeAuthorizationCodeFlow({
      code: 'test-code',
      returnedState: 'expected-state',
      storedState: 'expected-state',
      codeVerifier: 'verifier',
      config,
      fetchImpl: fetchMock,
    });

    expect(fetchDiscoveryMock).toHaveBeenCalledWith(config.discoveryUrl, fetchMock);
    expect(createAuthorizationCodeClientMock).toHaveBeenCalledWith(config, discovery);
    expect(oauthClientMock.getToken).toHaveBeenCalledWith({
      code: 'test-code',
      redirect_uri: config.callbackUrl,
      code_verifier: 'verifier',
    });
    expect(fetchMock).toHaveBeenCalledWith(discovery.userinfo_endpoint, {
      method: 'GET',
      headers: {
        Authorization: 'Bearer access-token',
      },
      cache: 'no-store',
    });
    expect(session).toEqual({
      sub: 'user-123',
      email: 'oidc@example.com',
      name: 'OIDC Test User',
      accessToken: 'access-token',
      idToken: 'id-token',
    });
  });

  it('rejects a mismatched callback state', async () => {
    await expect(
      completeAuthorizationCodeFlow({
        code: 'test-code',
        returnedState: 'unexpected-state',
        storedState: 'expected-state',
        codeVerifier: 'verifier',
        config,
        fetchImpl: vi.fn(),
      })
    ).rejects.toThrow('State mismatch');
  });

  it('rejects missing code verifier', async () => {
    await expect(
      completeAuthorizationCodeFlow({
        code: 'test-code',
        returnedState: 'expected-state',
        storedState: 'expected-state',
        codeVerifier: undefined,
        config,
        fetchImpl: vi.fn(),
      })
    ).rejects.toThrow('Missing PKCE verifier');
  });

  it('includes token endpoint status and provider details when available', async () => {
    oauthClientMock.getToken.mockRejectedValueOnce({
      output: {
        statusCode: 401,
        payload: {
          statusCode: 401,
          error: 'invalid_client',
          message: 'Response Error: 401 Unauthorized',
        },
      },
      data: {
        error: 'invalid_client',
        error_description: 'Client authentication failed',
      },
    });

    await expect(
      completeAuthorizationCodeFlow({
        code: 'test-code',
        returnedState: 'expected-state',
        storedState: 'expected-state',
        codeVerifier: 'verifier',
        config,
        fetchImpl: vi.fn(),
      })
    ).rejects.toThrow(
      'Token exchange failed with status 401 | error=invalid_client | details=Client authentication failed'
    );
  });

  it('rejects when userinfo endpoint returns non-2xx', async () => {
    oauthClientMock.getToken.mockResolvedValueOnce({
      token: {
        access_token: 'access-token',
        id_token: 'id-token',
      },
    });

    const fetchMock = vi.fn().mockResolvedValueOnce(new Response('Forbidden', { status: 403 }));

    await expect(
      completeAuthorizationCodeFlow({
        code: 'test-code',
        returnedState: 'expected-state',
        storedState: 'expected-state',
        codeVerifier: 'verifier',
        config,
        fetchImpl: fetchMock,
      })
    ).rejects.toThrow('Userinfo failed with status 403');
  });

  it('rejects when discovery fetch fails', async () => {
    fetchDiscoveryMock.mockRejectedValueOnce(new Error('OIDC discovery failed with status 404'));

    await expect(
      completeAuthorizationCodeFlow({
        code: 'test-code',
        returnedState: 'expected-state',
        storedState: 'expected-state',
        codeVerifier: 'verifier',
        config,
        fetchImpl: vi.fn(),
      })
    ).rejects.toThrow('OIDC discovery failed with status 404');
  });
});
