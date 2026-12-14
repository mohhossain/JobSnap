// Expo's generic environment index permits arbitrary values. Declare the fields
// we consume precisely; runtime validation still treats their values as untrusted.
export {};

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      readonly EXPO_PUBLIC_APP_ENV?: string;
      readonly EXPO_PUBLIC_API_URL?: string;
      readonly EXPO_PUBLIC_SUPABASE_URL?: string;
      readonly EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?: string;
    }
  }
}
