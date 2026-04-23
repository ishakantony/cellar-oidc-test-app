import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { readAppConfig } from '@/lib/app-config';
import { decodeSession, SESSION_COOKIE_NAME } from '@/lib/session';

export default async function ProtectedPage() {
  const config = readAppConfig();
  const cookieStore = await cookies();
  const session = decodeSession(cookieStore.get(SESSION_COOKIE_NAME)?.value, config.sessionSecret);

  if (!session) {
    redirect('/');
  }

  return (
    <main>
      <div className="card">
        <p>Authenticated with Cellar</p>
        <h1>Protected Page</h1>
        <p>
          <strong>sub:</strong> {session.sub}
        </p>
        <p>
          <strong>email:</strong> {session.email ?? 'n/a'}
        </p>
        <p>
          <strong>name:</strong> {session.name ?? 'n/a'}
        </p>
        <pre style={{ marginTop: 16, padding: 12, background: '#f5f1e8', borderRadius: 8, overflow: 'auto' }}>
          <code>{JSON.stringify(session, null, 2)}</code>
        </pre>
        <div className="actions">
          <Link className="button secondary" href="/">
            Back home
          </Link>
          <a className="button secondary" href="/logout">
            Logout
          </a>
        </div>
      </div>
    </main>
  );
}
