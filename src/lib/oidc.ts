import { createHash, randomBytes } from 'node:crypto';

import type { AppConfig } from './app-config';

type AuthorizationCodeClientConfig = {
  client: {
    id: string;
    secret: string;
  };
  auth: {
    authorizeHost: string;
    authorizePath: string;
    tokenHost: string;
    tokenPath: string;
  };
  options: {
    authorizationMethod: 'header';
  };
};

export type AuthorizationCodeClient = {
  authorizeURL(params: Record<string, string>): string;
  getToken(params: Record<string, string>): Promise<{
    token: {
      access_token: string;
      id_token?: string;
    };
  }>;
};

const { AuthorizationCode } = require('simple-oauth2') as {
  AuthorizationCode: new (config: AuthorizationCodeClientConfig) => AuthorizationCodeClient;
};

export type OidcDiscoveryDocument = {
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint: string;
};

export function createRandomValue(size = 32) {
  return randomBytes(size).toString('base64url');
}

export function createCodeChallenge(verifier: string) {
  return createHash('sha256').update(verifier).digest('base64url');
}

export function createPkcePair() {
  const verifier = createRandomValue(32);
  return {
    verifier,
    challenge: createCodeChallenge(verifier),
  };
}

export async function fetchDiscovery(discoveryUrl: string, fetchImpl: typeof fetch = fetch) {
  const response = await fetchImpl(discoveryUrl, {
    method: 'GET',
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`OIDC discovery failed with status ${response.status}`);
  }

  return (await response.json()) as OidcDiscoveryDocument;
}

function splitEndpoint(endpoint: string) {
  const url = new URL(endpoint);

  return {
    host: url.origin,
    path: `${url.pathname}${url.search}`,
  };
}

export function createAuthorizationCodeClient(
  config: AppConfig,
  discovery: OidcDiscoveryDocument
): AuthorizationCodeClient {
  const authorizeEndpoint = splitEndpoint(discovery.authorization_endpoint);
  const tokenEndpoint = splitEndpoint(discovery.token_endpoint);

  return new AuthorizationCode({
    client: {
      id: config.clientId,
      secret: config.clientSecret,
    },
    auth: {
      authorizeHost: authorizeEndpoint.host,
      authorizePath: authorizeEndpoint.path,
      tokenHost: tokenEndpoint.host,
      tokenPath: tokenEndpoint.path,
    },
    options: {
      authorizationMethod: 'header',
    },
  });
}
