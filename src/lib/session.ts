import { createHmac, timingSafeEqual } from 'node:crypto';

export const SESSION_COOKIE_NAME = 'oidc_dummy_session';
export const STATE_COOKIE_NAME = 'oidc_dummy_state';
export const VERIFIER_COOKIE_NAME = 'oidc_dummy_verifier';

export type DummySession = {
  sub: string;
  email?: string;
  name?: string;
  accessToken: string;
  idToken?: string;
};

function sign(value: string, secret: string) {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

export function encodeSession(session: DummySession, secret: string) {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

export function decodeSession(raw: string | undefined, secret: string): DummySession | null {
  if (!raw) {
    return null;
  }

  const [payload, signature] = raw.split('.');

  if (!payload || !signature) {
    return null;
  }

  const expected = sign(payload, secret);

  if (expected.length !== signature.length) {
    return null;
  }

  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as DummySession;
  } catch {
    return null;
  }
}
