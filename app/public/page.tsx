import Link from 'next/link';

export default function PublicPage() {
  return (
    <main className="shell">
      <section className="panel">
        <div className="eyebrow-row">
          <p className="eyebrow">Public route</p>
          <span className="status-pill status-active">no auth required</span>
        </div>

        <div className="hero-copy">
          <h1>Public page</h1>
          <p className="lede">
            This page is intentionally open so you can compare an unrestricted route with the protected
            OIDC-backed flow.
          </p>
        </div>

        <div className="meta-grid" aria-label="Public page summary">
          <div className="meta-card">
            <span className="meta-label">access</span>
            <strong>anonymous</strong>
          </div>
          <div className="meta-card">
            <span className="meta-label">purpose</span>
            <strong>demo route</strong>
          </div>
          <div className="meta-card">
            <span className="meta-label">content</span>
            <strong>dummy data</strong>
          </div>
        </div>

        <div className="code-block">
          <pre>
            <code>
              {JSON.stringify(
                {
                  message: 'Hello from the public page.',
                  notes: [
                    'Anyone can open this route.',
                    'Use /protected to verify auth enforcement.',
                    'Use /login to start the OIDC flow.',
                  ],
                },
                null,
                2
              )}
            </code>
          </pre>
        </div>

        <div className="actions">
          <Link className="button secondary" href="/">
            Back home
          </Link>
          <Link className="button secondary" href="/protected">
            Try protected page
          </Link>
        </div>
      </section>
    </main>
  );
}
