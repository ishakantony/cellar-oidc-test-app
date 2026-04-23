import { describe, expect, it } from 'vitest';

import { decodeSession, encodeSession } from './session';

describe('session helpers', () => {
  it('round-trips a signed dummy app session', () => {
    const raw = encodeSession(
      {
        sub: 'user-123',
        email: 'oidc@example.com',
        name: 'OIDC Test User',
        accessToken: 'access-token',
      },
      'session-secret'
    );

    expect(decodeSession(raw, 'session-secret')).toEqual({
      sub: 'user-123',
      email: 'oidc@example.com',
      name: 'OIDC Test User',
      accessToken: 'access-token',
    });
  });

  it('rejects a tampered session payload', () => {
    const raw = encodeSession(
      {
        sub: 'user-123',
        accessToken: 'access-token',
      },
      'session-secret'
    );

    expect(decodeSession(`${raw}tampered`, 'session-secret')).toBeNull();
  });

  it('rejects a session signed with the wrong secret', () => {
    const raw = encodeSession(
      {
        sub: 'user-123',
        accessToken: 'access-token',
      },
      'session-secret'
    );

    expect(decodeSession(raw, 'wrong-secret')).toBeNull();
  });

  it('rejects a malformed format without dot separator', () => {
    expect(decodeSession('no-dot-separator', 'session-secret')).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(decodeSession(undefined, 'session-secret')).toBeNull();
  });
});
