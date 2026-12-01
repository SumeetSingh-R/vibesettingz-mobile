import { SITE_URL } from './config';
import { supabase } from './supabase';

type Options = { method?: 'GET' | 'POST'; body?: unknown; auth?: boolean };

/** Call the vibesettinz backend. Throws an Error whose message is safe to show to the person. */
export async function api<T = any>(path: string, { method = 'GET', body, auth = false }: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (body) headers['content-type'] = 'application/json';
  if (auth) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) throw new Error('Sign in to use this feature.');
    headers.authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(`${SITE_URL}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  let data: any = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) throw new Error(data?.error?.message ?? `Request failed (${res.status}).`);
  return data as T;
}
