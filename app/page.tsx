import { cookies } from 'next/headers';
import Link from 'next/link';

import { readAppConfig } from '@/lib/app-config';
import { decodeSession, SESSION_COOKIE_NAME } from '@/lib/session';

export default async function HomePage() {
  const config = readAppConfig();
  const cookieStore = await cookies();
  const session = decodeSession(cookieStore.get(SESSION_COOKIE_NAME)?.value, config.sessionSecret);

  return (
    <main>
      <div className="card">
        <p>Local test app for Cellar as an OpenID Connect provider.</p>
        <h1>Cellar OIDC Test Client App</h1>
        <p>
          Click login to start an authorization-code + PKCE flow against Cellar. If you already have
          a Cellar session, the round-trip should complete without another login prompt.
        </p>
        <div className="actions">
          <a className="button" href="/login">
            Login with Cellar
          </a>
          {session ? (
            <>
              <Link className="button secondary" href="/protected">
                Go to protected page
              </Link>
              <a className="button secondary" href="/logout">
                Clear local session
              </a>
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}
