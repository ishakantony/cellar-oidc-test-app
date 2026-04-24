import { cookies } from 'next/headers';
import Link from 'next/link';

import { readAppConfig } from '@/lib/app-config';
import { decodeSession, SESSION_COOKIE_NAME } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const config = readAppConfig();
  const cookieStore = await cookies();
  const session = decodeSession(cookieStore.get(SESSION_COOKIE_NAME)?.value, config.sessionSecret);

  return (
    <main className="shell">
      <section className="panel hero-panel">
        <div className="eyebrow-row">
          <p className="eyebrow">OAuth 2.0 test client</p>
          <span className={`status-pill ${session ? 'status-active' : ''}`}>
            {session ? 'session active' : 'session idle'}
          </span>
        </div>

        <div className="hero-copy">
          <h1>Cellar OIDC test app</h1>
          <p className="lede">
            Start an authorization code flow with PKCE against Cellar, then inspect the local
            session after the callback finishes.
          </p>
        </div>

        <div className="meta-grid" aria-label="Application summary">
          <div className="meta-card">
            <span className="meta-label">provider</span>
            <strong>Cellar</strong>
          </div>
          <div className="meta-card">
            <span className="meta-label">flow</span>
            <strong>code + PKCE</strong>
          </div>
          <div className="meta-card">
            <span className="meta-label">local state</span>
            <strong>{session ? 'available' : 'empty'}</strong>
          </div>
        </div>

        <div className="actions">
          <a className="button" href="/login">
            Login with Cellar
          </a>
          <Link className="button secondary" href="/protected">
            Open protected page
          </Link>
          <Link className="button secondary" href="/public">
            Open public page
          </Link>
          {session ? (
            <a className="button secondary" href="/logout">
              Clear local session
            </a>
          ) : null}
        </div>
      </section>
    </main>
  );
}
