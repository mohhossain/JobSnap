import { parsePublicEnv } from '@jobsnap/validation';

// Explicit references are required for Next.js build-time public-variable inlining.
export function getPublicEnv() {
  return parsePublicEnv({
    appEnv:
      process.env.NEXT_PUBLIC_APP_ENV ??
      (process.env.NODE_ENV === 'production' ? 'production' : 'development'),
    apiUrl: process.env.NEXT_PUBLIC_API_URL,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
