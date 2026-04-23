# Cellar OIDC Test Client App

This is a local-only relying-party app used to test Cellar as an OIDC provider.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Ensure Cellar is running on `http://localhost:3000`.
3. Set the following required variables in `.env.local`:
   - `DUMMY_APP_BASE_URL` — the test client app URL (default: `http://localhost:3001`)
   - `CELLAR_DISCOVERY_URL` — Cellar's OpenID Connect discovery endpoint (default: `http://localhost:3000/api/auth/.well-known/openid-configuration`)
   - `OIDC_DUMMY_APP_CLIENT_ID` — the client ID registered in Cellar (default: `oidc-dummy-app`)
   - `OIDC_DUMMY_APP_CLIENT_SECRET` — must match Cellar's `OIDC_DUMMY_APP_OIDC_SECRET`
   - `DUMMY_APP_SESSION_SECRET` — a long random string for session encryption
4. Start this app with `npm run dev`. It runs on `http://localhost:3001`.

## Flow

- `/` shows the login entry point
- `/login` redirects to Cellar authorize with PKCE
- `/auth/callback` exchanges the code and creates a local session
- `/protected` shows the authenticated page
- `/logout` clears only the dummy-app session

## Manual Verification

1. In the Cellar root app, set `OIDC_DUMMY_APP_OIDC_SECRET` in `.env`.
2. Run `npm run auth:sync-clients` from the Cellar root.
3. Start Cellar with `npm run dev`.
4. In `cellar-oidc-test-app`, copy `.env.example` to `.env.local` and set the same client secret value.
5. Start the test client app with `npm run dev`.
6. Open `http://localhost:3001`.
7. Click `Login with Cellar`.
8. Confirm you land on `http://localhost:3001/protected`.
9. Click `Logout`.
10. Open `/protected` directly and confirm it redirects to `/`.
11. Click `Login with Cellar` again while still signed into Cellar and confirm the redirect completes without a second login prompt.
