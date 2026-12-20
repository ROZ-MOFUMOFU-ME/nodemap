// =============================================================================
//  site.config.ts — EDIT EVERYTHING USER-FACING HERE
// =============================================================================
//  This is the single place to change the headings, table column labels, the
//  map defaults, and all of the footer text (links, social icons, donation
//  addresses). The React app (src/App.tsx) only reads from this file, so you
//  never have to dig through the component tree to rename a heading.
//
//  After editing, run `npm run build` (production) or just save while
//  `npm run dev` is running (the page hot-reloads).
// =============================================================================

export interface ContactLink {
  /** Font Awesome class string, e.g. "fab fa-x-twitter fa-fw". */
  icon: string
  url: string
}

export interface Donation {
  coin: string
  address: string
}

export interface SiteConfig {
  title: string
  headings: { map: string; table: string }
  columns: string[]
  map: {
    center: [number, number]
    zoom: number
    tileUrl: string
    attribution: string
    tileUrlDark: string
    attributionDark: string
    marker: {
      iconUrl: string
      iconSize: [number, number]
      iconAnchor: [number, number]
      popupAnchor: [number, number]
      /** Optional shadow image drawn under the pin (e.g. Leaflet's marker-shadow.png). */
      shadowUrl?: string
      shadowSize?: [number, number]
      shadowAnchor?: [number, number]
    }
  }
  footer: {
    projectName: string
    projectUrl: string
    author: string
    authorUrl: string
    licenseName: string
    licenseUrl: string
    contact: ContactLink[]
    githubStar: { user: string; repo: string } | null
    donations: Donation[]
  }
  /**
   * Reverse-DNS (PTR) overrides for specific IP addresses — force a hostname for an
   * address that has none, or show a friendlier name. Keys are the bare IP as shown in
   * the table (IPv4 or IPv6, no brackets or port). Matching ignores case and IPv6
   * formatting differences (leading zeros / "::" compression).
   */
  dnsOverrides: Record<string, string>
}

const siteConfig: SiteConfig = {
  // Browser tab title and the two section headings on the page.
  title: 'Node Map',
  headings: {
    map: 'Node Map',
    table: 'Node Info',
  },

  // Column headers for the "Node Info" table, left to right.
  columns: ['Address', 'User Agent', 'Height', 'Country', 'Location', 'Network'],

  // OpenStreetMap defaults.
  map: {
    center: [25, -0.0005], // [latitude, longitude]
    zoom: 2,
    tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    // Dark-mode tiles (CARTO Dark Matter), switched automatically with the theme toggle.
    // CARTO basemaps require a free API key (https://carto.com/basemaps/apikey): put it in
    // .env as VITE_CARTO_API_KEY and it replaces `{key}` at build time. Without a key the
    // light tiles above are reused and darkened with a CSS filter (src/index.css).
    tileUrlDark: 'https://basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png?key={key}',
    attributionDark:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
    // Map marker pin. To use your OWN pin, set `iconUrl` to any image URL or an
    // inline SVG/PNG data URI. `iconAnchor` is the pixel that sits exactly on the
    // coordinate (here the tip of the pin); `popupAnchor` is the popup offset from it.
    // A pin drawn in Leaflet's classic 25x41 shape (e.g. a coin logo on a pin) fits with
    // iconSize [25, 41], iconAnchor [12, 41], popupAnchor [1, -34], plus Leaflet's shadow:
    // shadowUrl 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
    // shadowSize [41, 41] (the shadow is anchored like the icon unless shadowAnchor is set).
    marker: {
      iconUrl:
        'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32"%3E%3Cpath fill="%232563eb" d="M12 0C5.373 0 0 5.373 0 12c0 8.4 12 20 12 20s12-11.6 12-20C24 5.373 18.627 0 12 0z"/%3E%3Ccircle cx="12" cy="12" r="5" fill="%23fff"/%3E%3C/svg%3E',
      iconSize: [30, 40],
      iconAnchor: [15, 40],
      popupAnchor: [0, -36],
    },
  },

  // Everything in the page footer.
  footer: {
    projectName: 'nodemap',
    projectUrl: 'https://github.com/ROZ-MOFUMOFU-ME/nodemap',
    author: 'ROZ',
    authorUrl: 'https://github.com/ROZ-MOFUMOFU-ME',
    licenseName: 'MIT License',
    licenseUrl: 'https://en.wikipedia.org/wiki/MIT_License',

    // Contact / social links. `icon` is a Font Awesome class string.
    contact: [
      { icon: 'fab fa-x-twitter fa-fw', url: 'https://twitter.com/ROZ_mofumofu_me' },
      { icon: 'fas fa-envelope fa-fw', url: 'mailto:mail@mofumofu.me' },
      { icon: 'fab fa-discord fa-fw', url: 'https://discord.gg/zHUdQy2NzU' },
      { icon: 'fab fa-github fa-fw', url: 'https://github.com/ROZ-MOFUMOFU-ME' },
    ],

    // GitHub "star" button (set to null to hide it).
    githubStar: { user: 'ROZ-MOFUMOFU-ME', repo: 'nodemap' },

    // Donation addresses shown at the bottom of the footer.
    donations: [
      { coin: 'BTC', address: '3FpbJ5cotwPZQn9fcdZrPv4h72XquzEvez' },
      { coin: 'ETH', address: '0xc664a0416c23b1b13a18e86cb5fdd1007be375ae' },
      { coin: 'LTC', address: 'Lh96WZ7Rw9Wf4GDX2KXpzieneZFV5Xe5ou' },
      { coin: 'BCH', address: 'pzdsppue8uwc20x35psaqq8sgchkenr49c0qxzazxu' },
      { coin: 'ETC', address: '0xc664a0416c23b1b13a18e86cb5fdd1007be375ae' },
      { coin: 'MONA', address: 'mona1qtyk2cl89wz3kl4kqa2jjku7948phqhcqt80g4z' },
    ],
  },

  // Reverse-DNS (PTR) overrides. Key = bare IP (IPv4 or IPv6) as shown in the table,
  // value = the hostname to display. Handy for addresses that have no PTR record.
  dnsOverrides: {
    '8.8.8.8': 'dns.google',
    '1.1.1.1': 'one.one.one.one',
    // IPv6 works too — write it in any valid form (case and "::" compression ignored):
    '2001:4860:4860::8888': 'dns.google',
    '2606:4700:4700::1111': 'one.one.one.one',
  },
}

export default siteConfig
