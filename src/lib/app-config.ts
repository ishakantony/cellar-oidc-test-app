export type AppConfig = {
  appBaseUrl: string;
  callbackUrl: string;
  discoveryUrl: string;
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
};

function requireEnv(env: Record<string, string | undefined>, name: string) {
  const value = env[name];

  if (!value) {
    throw new Error(`Missing required env var ${name}`);
  }

  return value;
}

export function readAppConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const appBaseUrl = requireEnv(env, 'DUMMY_APP_BASE_URL').replace(/\/+$/, '');

  return {
    appBaseUrl,
    callbackUrl: `${appBaseUrl}/auth/callback`,
    discoveryUrl: requireEnv(env, 'CELLAR_DISCOVERY_URL'),
    clientId: requireEnv(env, 'OIDC_DUMMY_APP_CLIENT_ID'),
    clientSecret: requireEnv(env, 'OIDC_DUMMY_APP_CLIENT_SECRET'),
    sessionSecret: requireEnv(env, 'DUMMY_APP_SESSION_SECRET'),
  };
}
