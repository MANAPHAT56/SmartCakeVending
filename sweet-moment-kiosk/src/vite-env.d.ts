/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PROXY_API_TARGET: string;
  readonly VITE_MACHINE_ID: string;
  readonly VITE_API_BASE_URL: string;
  readonly VITE_REFRESH_MS: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
