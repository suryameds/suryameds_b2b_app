import { config } from './config';
import { supabase } from './supabase';

/** A failed API call, with a message that is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * Calls the website's mobile API (`/api/mobile/...`) as the signed-in user.
 * The server verifies the login token and looks up the user's business itself; the app never sends
 * organisation or customer ids it could fake.
 */
export async function api<T>(path: string, body?: unknown, init: { method?: 'GET' | 'POST' } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError('Please sign in again.', 401);
  if (!config.portalUrl) throw new ApiError('The app is not configured yet (missing website address).', 0);

  const method = init.method ?? (body === undefined ? 'GET' : 'POST');
  let res: Response;
  try {
    res = await fetch(`${config.portalUrl}/api/mobile/${path.replace(/^\/+/, '')}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError('No internet connection. Please try again.', 0);
  }

  const payload = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) {
    if (res.status === 401) await supabase.auth.signOut();
    throw new ApiError(payload?.error ?? 'Something went wrong. Please try again.', res.status);
  }
  return payload as T;
}
