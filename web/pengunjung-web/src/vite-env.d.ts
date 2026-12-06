/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_ANDROID_APK_URL?: string;
  readonly VITE_ANDROID_APP_VERSION?: string;
  readonly VITE_ANDROID_APK_FILENAME?: string;
  readonly VITE_ANDROID_APK_SIZE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
