import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { readAppConfig } from '@/lib/app-config';
import { decodeSession, SESSION_COOKIE_NAME } from '@/lib/session';

export const dynamic = 'force-dynamic';

function decodeJwtPayload(token: string | undefined) {
  if (!token) {
    return null;
  }

  const [, payload] = token.split('.');

  if (!payload) {
    return null;
  }

  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export default async function ProtectedPage() {
  const config = readAppConfig();
  const cookieStore = await cookies();
  const session = decodeSession(cookieStore.get(SESSION_COOKIE_NAME)?.value, config.sessionSecret);

  if (!session) {
    redirect('/');
  }

  if (!session) {
    return null;
  }

  const decodedIdToken = decodeJwtPayload(session.idToken);

  return (
    <main className="shell">
      <section className="panel">
        <div className="eyebrow-row">
          <p className="eyebrow">Authenticated session</p>
          <span className="status-pill status-active">callback complete</span>
        </div>

        <div className="hero-copy">
          <h1>Protected page</h1>
          <p className="lede">The local session cookie decoded successfully and the claims are available below.</p>
        </div>

        <dl className="details-grid">
          <div className="detail-card">
            <dt>sub</dt>
            <dd>{session.sub}</dd>
          </div>
          <div className="detail-card">
            <dt>email</dt>
            <dd>{session.email ?? 'n/a'}</dd>
          </div>
          <div className="detail-card">
            <dt>name</dt>
            <dd>{session.name ?? 'n/a'}</dd>
          </div>
        </dl>

        <div className="code-block">
          <pre>
            <code>{JSON.stringify(session, null, 2)}</code>
          </pre>
        </div>

        <div className="hero-copy">
          <h2>Decoded ID token</h2>
          <p className="lede">
            {session.idToken
              ? 'The payload from the returned idToken is decoded below.'
              : 'No idToken was included in the session.'}
          </p>
        </div>

        <div className="code-block">
          <pre>
            <code>{JSON.stringify(decodedIdToken, null, 2) ?? 'null'}</code>
          </pre>
        </div>

        <div className="actions">
          <Link className="button secondary" href="/">
            Back home
          </Link>
          <a className="button secondary" href="/logout">
            Logout
          </a>
        </div>
      </section>
    </main>
  );
}
