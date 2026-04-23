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

function getTokenExchangeErrorDetails(error: unknown) {
  if (!error || typeof error !== 'object') {
    return null;
  }

  const output = 'output' in error && error.output && typeof error.output === 'object' ? error.output : null;
  const payload =
    output && 'payload' in output && output.payload && typeof output.payload === 'object'
      ? output.payload
      : null;
  const data = 'data' in error && error.data && typeof error.data === 'object' ? error.data : null;

  const statusCode =
    output && 'statusCode' in output && typeof output.statusCode === 'number' ? output.statusCode : null;

  const providerError =
    payload &&
    'error' in payload &&
    typeof payload.error === 'string' &&
    payload.error.length > 0
      ? payload.error
      : data && 'error' in data && typeof data.error === 'string' && data.error.length > 0
        ? data.error
        : null;

  const providerDescription =
    data &&
    'error_description' in data &&
    typeof data.error_description === 'string' &&
    data.error_description.length > 0
      ? data.error_description
      : payload &&
          'message' in payload &&
          typeof payload.message === 'string' &&
          payload.message.length > 0
        ? payload.message
        : null;

  if (!statusCode) {
    return null;
  }

  return {
    statusCode,
    providerError,
    providerDescription,
  };
}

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
    const details = getTokenExchangeErrorDetails(error);

    if (details) {
      const parts = [`Token exchange failed with status ${details.statusCode}`];

      if (details.providerError) {
        parts.push(`error=${details.providerError}`);
      }

      if (details.providerDescription) {
        parts.push(`details=${details.providerDescription}`);
      }

      throw new Error(parts.join(' | '));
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
