/**
 * Public settings, read from EXPO_PUBLIC_ variables at build time (see .env.example).
 * These are visible inside the app, so they must never hold secrets. The Supabase publishable key is
 * public by design: row-level security and the website's server checks protect the data.
 */
export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  /** The Surya Meds Business website. The app's data API lives under /api/mobile on it. */
  portalUrl: (process.env.EXPO_PUBLIC_PORTAL_URL ?? '').replace(/\/+$/, ''),
};

export const missingConfig = Object.entries(config)
  .filter(([, v]) => !v)
  .map(([k]) => k);
