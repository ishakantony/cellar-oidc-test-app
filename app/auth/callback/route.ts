import { NextResponse } from 'next/server';

import { readAppConfig } from '@/lib/app-config';
import { completeAuthorizationCodeFlow } from '@/lib/callback';
import {
  encodeSession,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  VERIFIER_COOKIE_NAME,
} from '@/lib/session';

export async function GET(request: Request) {
  const config = readAppConfig();
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');

  if (error) {
    console.error('OIDC authorization error:', error, url.searchParams.get('error_description'));
    const response = NextResponse.redirect(new URL('/', config.appBaseUrl));
    const secure = new URL(config.appBaseUrl).protocol === 'https:';

    response.cookies.set({
      name: STATE_COOKIE_NAME,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 0,
    });
    response.cookies.set({
      name: VERIFIER_COOKIE_NAME,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 0,
    });

    return response;
  }

  if (!code) {
    const response = new NextResponse('Missing code', { status: 400 });
    const secure = new URL(config.appBaseUrl).protocol === 'https:';

    response.cookies.set({
      name: STATE_COOKIE_NAME,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 0,
    });
    response.cookies.set({
      name: VERIFIER_COOKIE_NAME,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 0,
    });

    return response;
  }

  const cookieHeader = request.headers.get('cookie') ?? '';
  const cookies = Object.fromEntries(
    cookieHeader
      .split(';')
      .map(cookie => cookie.trim())
      .filter(Boolean)
      .map(cookie => {
        const [name, ...value] = cookie.split('=');
        return [name, value.join('=')];
      })
  );

  let session;
  try {
    session = await completeAuthorizationCodeFlow({
      code,
      returnedState: state,
      storedState: cookies[STATE_COOKIE_NAME],
      codeVerifier: cookies[VERIFIER_COOKIE_NAME],
      config,
    });
  } catch (err) {
    console.error('OIDC callback failed:', err);
    const response = NextResponse.redirect(new URL('/', config.appBaseUrl));
    const secure = new URL(config.appBaseUrl).protocol === 'https:';

    response.cookies.set({
      name: STATE_COOKIE_NAME,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 0,
    });
    response.cookies.set({
      name: VERIFIER_COOKIE_NAME,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      path: '/',
      maxAge: 0,
    });

    return response;
  }

  const response = NextResponse.redirect(new URL('/protected', config.appBaseUrl));
  const secure = new URL(config.appBaseUrl).protocol === 'https:';

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: encodeSession(session, config.sessionSecret),
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 3600,
  });
  response.cookies.set({
    name: STATE_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 0,
  });
  response.cookies.set({
    name: VERIFIER_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 0,
  });

  return response;
}
