import { describe, expect, it } from 'vitest'
import config, { type SiteConfig } from '../site.config'
import { DARK_FILTER_CLASS, resolveTileLayer } from '../src/tiles'

const map: SiteConfig['map'] = {
  ...config.map,
  tileUrl: 'https://light.example/{z}/{x}/{y}.png',
  attribution: 'light attribution',
  tileUrlDark: 'https://dark.example/{z}/{x}/{y}.png?key={key}',
  attributionDark: 'dark attribution',
}

describe('resolveTileLayer', () => {
  it('uses the light tiles in light mode, even with an API key', () => {
    expect(resolveTileLayer(false, 'abc', map)).toEqual({
      url: map.tileUrl,
      attribution: map.attribution,
      className: '',
    })
  })

  it('fills the API key into the dark tile URL', () => {
    expect(resolveTileLayer(true, 'my key', map)).toEqual({
      url: 'https://dark.example/{z}/{x}/{y}.png?key=my%20key',
      attribution: map.attributionDark,
      className: '',
    })
  })

  it('falls back to filtered light tiles when the dark URL needs a key and none is set', () => {
    for (const apiKey of [undefined, '', '   ']) {
      expect(resolveTileLayer(true, apiKey, map)).toEqual({
        url: map.tileUrl,
        attribution: map.attribution,
        className: DARK_FILTER_CLASS,
      })
    }
  })

  it('uses a dark tile URL that needs no key as-is', () => {
    const keyless = { ...map, tileUrlDark: 'https://dark.example/{z}/{x}/{y}.png' }
    expect(resolveTileLayer(true, undefined, keyless)).toEqual({
      url: keyless.tileUrlDark,
      attribution: keyless.attributionDark,
      className: '',
    })
  })

  it('ships a site.config.ts dark URL that takes the CARTO key', () => {
    expect(config.map.tileUrlDark).toContain('{key}')
    expect(resolveTileLayer(true, undefined).className).toBe(DARK_FILTER_CLASS)
  })
})
