import { NextResponse } from 'next/server';

import { SESSION_COOKIE_NAME } from '@/lib/session';

export async function GET(request: Request) {
  const response = NextResponse.redirect(new URL('/', request.url));
  const secure = new URL(request.url).protocol === 'https:';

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
