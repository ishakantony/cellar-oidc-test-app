# Cellar OIDC Test Client App

This is a small relying-party application for testing Cellar's OpenID Connect provider implementation.
It behaves like a real OIDC client, but keeps the surface area intentionally narrow so the Cellar auth
flow is easy to exercise during local development.

Use this app to verify that Cellar can:

- publish a working OIDC discovery document
- start an authorization code flow with PKCE
- return and validate `state`
- exchange an authorization code for tokens
- return profile claims through the configured scopes
- support an app-local authenticated session after callback completion
- distinguish public routes from protected routes

This app is not the Cellar product UI and is not meant to be a production authentication starter kit.
It is a focused test client for validating Cellar's OIDC behavior end to end.

## What It Does

- `/` shows the test client entry point and current local session state.
- `/public` is intentionally open and requires no login.
- `/login` loads Cellar's discovery document, creates PKCE and state values, then redirects to Cellar's authorization endpoint.
- `/auth/callback` validates the returned state, exchanges the authorization code, builds a signed local session cookie, and redirects to `/protected`.
- `/protected` requires the local test-client session and shows the decoded session and ID-token payload.
- `/logout` clears only this test client's local session cookie. It does not sign the user out of Cellar.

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

## Scripts

```sh
npm run dev
npm run build
npm run start
npm run lint
npm run test
```

## Docker

To run the test client in Docker:

```sh
docker compose up
```

The app is available at `http://localhost:3001`.

Use `docker compose up --build` after changing app code or dependencies.

The compose file includes local defaults that match the development setup. If Cellar is running on your host machine, the container reaches it through:

```sh
CELLAR_DISCOVERY_URL=http://host.docker.internal:3000/api/auth/.well-known/openid-configuration
```

For a real test flow, set `OIDC_DUMMY_APP_CLIENT_SECRET` to the same value as Cellar's `OIDC_DUMMY_APP_OIDC_SECRET`, and use a long random `DUMMY_APP_SESSION_SECRET`.

To build and push a multi-arch image:

```sh
make publish
```

This publishes `ishakantony/cellar-oidc-test-app:latest` for `linux/amd64` and `linux/arm64`. Override `TAG` when publishing a versioned image:

```sh
make publish TAG=0.1.0
```

To build a local image for the current machine only:

```sh
make image
```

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
