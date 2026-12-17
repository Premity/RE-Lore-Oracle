/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "true" builds the static GitHub Pages demo (stored responses, no backend). */
  readonly VITE_DEMO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
