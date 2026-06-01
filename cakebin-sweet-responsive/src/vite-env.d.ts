/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_REFRESH_MS: string;
  readonly VITE_PROXY_API_TARGET: string;
  readonly VITE_CONTACT_FACEBOOK_URL: string;
  readonly VITE_CONTACT_LINE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
