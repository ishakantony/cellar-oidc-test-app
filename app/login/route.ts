import { NextResponse } from 'next/server';

import { readAppConfig } from '@/lib/app-config';
import {
  createAuthorizationCodeClient,
  createPkcePair,
  createRandomValue,
  fetchDiscovery,
} from '@/lib/oidc';
import { STATE_COOKIE_NAME, VERIFIER_COOKIE_NAME } from '@/lib/session';

export async function GET(request: Request) {
  const config = readAppConfig();
  const discovery = await fetchDiscovery(config.discoveryUrl);
  const client = createAuthorizationCodeClient(config, discovery);
  const { verifier, challenge } = createPkcePair();
  const state = createRandomValue(16);

  const response = NextResponse.redirect(
    client.authorizeURL({
      redirect_uri: config.callbackUrl,
      scope: 'openid profile email',
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    })
  );

  const secure = new URL(request.url).protocol === 'https:';

  response.cookies.set({
    name: STATE_COOKIE_NAME,
    value: state,
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 600,
  });
  response.cookies.set({
    name: VERIFIER_COOKIE_NAME,
    value: verifier,
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 600,
  });

  return response;
}
