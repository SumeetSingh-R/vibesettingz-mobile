// Where the app finds its backend. Both are the website's own: the same database, the same /api.
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '@/shared/config/public.mjs';

export { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY };
/** The website's address. Its /api answers the app exactly as it answers the website. */
export const SITE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://astro-book-app.netlify.app').replace(/\/+$/, '');
