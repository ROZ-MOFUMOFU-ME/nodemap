/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** CARTO basemaps API key for the dark-mode map tiles (optional, baked in at build time). */
  readonly VITE_CARTO_API_KEY?: string
}
