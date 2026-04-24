import { NextResponse } from 'next/server';

import { readAppConfig } from '@/lib/app-config';
import { SESSION_COOKIE_NAME } from '@/lib/session';

export async function GET() {
  const config = readAppConfig();
  const response = NextResponse.redirect(new URL('/', config.appBaseUrl));
  const secure = new URL(config.appBaseUrl).protocol === 'https:';

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 0,
  });

  return response;
}
