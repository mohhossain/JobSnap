import { parsePublicEnv } from '@jobsnap/validation';

// Expo inlines only explicit EXPO_PUBLIC_* references. Nothing here is secret.
export const publicEnv = parsePublicEnv({
  appEnv:
    process.env.EXPO_PUBLIC_APP_ENV ??
    (process.env.NODE_ENV === 'production' ? 'production' : 'development'),
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
