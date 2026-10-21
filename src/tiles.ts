import config, { type SiteConfig } from '../site.config'

export interface TileLayerSettings {
  url: string
  attribution: string
  /** Leaflet `className` for the tile layer container (`''` for none). */
  className: string
}

/** Placeholder in `map.tileUrlDark` that is replaced with the CARTO basemaps API key. */
export const API_KEY_PLACEHOLDER = '{key}'

/** CSS class (see `src/index.css`) that darkens the light tiles with a filter. */
export const DARK_FILTER_CLASS = 'tiles-dark-filter'

/**
 * Pick the tile layer for the current theme.
 *
 * Dark mode uses `map.tileUrlDark` with `{key}` filled in from `VITE_CARTO_API_KEY`. CARTO
 * basemaps serve an "API key required" watermark without a key, so when the dark URL needs
 * a key and none is configured, the light tiles are reused and darkened with a CSS filter.
 */
export function resolveTileLayer(
  dark: boolean,
  apiKey: string | undefined,
  map: SiteConfig['map'] = config.map,
): TileLayerSettings {
  const light = { url: map.tileUrl, attribution: map.attribution, className: '' }
  if (!dark) return light

  const key = apiKey?.trim() ?? ''
  if (map.tileUrlDark.includes(API_KEY_PLACEHOLDER) && !key) {
    return { ...light, className: DARK_FILTER_CLASS }
  }
  return {
    url: map.tileUrlDark.replaceAll(API_KEY_PLACEHOLDER, encodeURIComponent(key)),
    attribution: map.attributionDark,
    className: '',
  }
}
