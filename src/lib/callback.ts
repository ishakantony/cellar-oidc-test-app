import type { AppConfig } from './app-config';
import { createAuthorizationCodeClient, fetchDiscovery } from './oidc';
import type { DummySession } from './session';

type CallbackInput = {
  code: string;
  returnedState: string | null;
  storedState: string | undefined;
  codeVerifier: string | undefined;
  config: AppConfig;
  fetchImpl?: typeof fetch;
};

export async function completeAuthorizationCodeFlow({
  code,
  returnedState,
  storedState,
  codeVerifier,
  config,
  fetchImpl = fetch,
}: CallbackInput): Promise<DummySession> {
  if (!returnedState || !storedState || returnedState !== storedState) {
    throw new Error('State mismatch');
  }

  if (!codeVerifier) {
    throw new Error('Missing PKCE verifier');
  }

  const discovery = await fetchDiscovery(config.discoveryUrl, fetchImpl);
  const client = createAuthorizationCodeClient(config, discovery);

  let tokenSet: {
    access_token: string;
    id_token?: string;
  };

  try {
    const accessToken = await client.getToken({
      code,
      redirect_uri: config.callbackUrl,
      code_verifier: codeVerifier,
    });
    tokenSet = accessToken.token;
  } catch (error) {
    const statusCode =
      error &&
      typeof error === 'object' &&
      'output' in error &&
      error.output &&
      typeof error.output === 'object' &&
      'statusCode' in error.output &&
      typeof error.output.statusCode === 'number'
        ? error.output.statusCode
        : null;

    if (statusCode) {
      throw new Error(`Token exchange failed with status ${statusCode}`);
    }

    throw error;
  }

  const userinfoResponse = await fetchImpl(discovery.userinfo_endpoint, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${tokenSet.access_token}`,
    },
    cache: 'no-store',
  });

  if (!userinfoResponse.ok) {
    throw new Error(`Userinfo failed with status ${userinfoResponse.status}`);
  }

  const userinfo = (await userinfoResponse.json()) as {
    sub: string;
    email?: string;
    name?: string;
  };

  return {
    sub: userinfo.sub,
    email: userinfo.email,
    name: userinfo.name,
    accessToken: tokenSet.access_token,
    idToken: tokenSet.id_token,
  };
}
