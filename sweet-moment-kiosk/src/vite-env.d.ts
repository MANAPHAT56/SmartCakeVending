/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PROXY_API_TARGET: string
  readonly VITE_MACHINE_ID: string
  // เพิ่มตัวแปรอื่นๆ ของคุณตรงนี้ได้เลยครับ
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}