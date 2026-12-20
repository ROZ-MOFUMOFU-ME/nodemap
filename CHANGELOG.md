# Changelog

All notable changes to this project are documented in this file. The format is based on
[Keep a Changelog](https://keepachangelog.com/), and this project adheres to
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- Peers are listed once per node. `getpeerinfo` returns one row per connection, so a node with
  both an outbound and an inbound connection (or one that had just reconnected) was counted and
  shown several times. Rows are now grouped by IP address, keeping the outbound connection (its
  port is the node's P2P port), otherwise the one with the highest starting height. Connections
  to the node's own addresses are left out, and each of its own addresses is shown once.
- A mining pool's block listener is no longer listed as a node. Pools built on node-stratum-pool
  (NOMP and its forks) connect to the daemon's P2P port to hear about new blocks; they announce
  the user agent `/node-stratum/` at height 0 and hold no chain. Where the pool ran on another
  host than the daemon, it was on the map as a node at 0 blocks. A node at the same address is
  still listed.
- The local node's user agent on daemons without `getnetworkinfo`: the `getinfo` fallback showed
  the build version (for example `v0.8.9.9-95338c8-dirty`) in place of a user agent. It now
  shows `/Name:0.8.9.9/`, taking the client name from a peer that announces the same version,
  or `v0.8.9.9` when no peer does.

### Added

- `NODE_ADDRESS` in `.env`: the local node's public name, such as `node.example.org:8333`. The
  node is listed under this name at the addresses of its A and AAAA records. Until now its name
  came from reverse DNS, which many hosts have for IPv4 only or not at all, and a daemon without
  `getnetworkinfo` had a single row, with the RPC port in place of the P2P port.
- `map.marker` in `site.config.ts` accepts optional `shadowUrl`, `shadowSize` and
  `shadowAnchor`, for pins drawn in the classic Leaflet shape with its shadow.

### Security

- body-parser 2.4.0 (through Express): fixes a denial of service with trailing bytes after a
  compressed request body (GHSA-27r3-jxmh-p828). cross-spawn 7.1.2 (development only): fixes
  argument injection on Windows (GHSA-m6qr-m48x-3xhh).

### Changed

- Updated the dependencies within their ranges: Vite 8.4, Vitest 5.1, ESLint 10.16,
  typescript-eslint 8.75, Prettier 3.10, Tailwind CSS 4.3.5, @vitejs/plugin-react 6.3 and the
  rest. TypeScript stays on 6.x.

## [0.5.1] - 2026-10-22

### Fixed

- Dark-mode map tiles: CARTO basemaps require an API key since September 2026 and serve
  "API key required" watermark tiles without one, which blanked the dark map. The dark tile
  URL (`site.config.ts` → `map.tileUrlDark`) now takes a free key through the new
  `VITE_CARTO_API_KEY` env var (read at build time); without a key, dark mode darkens the
  OpenStreetMap tiles with a CSS filter instead of showing the watermark.

### Changed

- Requires **Node.js 22.12+** (Node 20 is end-of-life). CI runs on Node 22 / 24 / 26 with
  `actions/checkout@v7` and `actions/setup-node@v7`.
- Updated all dependencies to their latest releases: Vitest 5, @types/node 26, React 19.3,
  Vite 8.3, ESLint 10.13, typescript-eslint 8.72, Express 5.3, Tailwind CSS 4.3.3, tsx 4.23,
  Prettier 3.9 and the rest. TypeScript stays on 6.x until typescript-eslint supports
  TypeScript 7.
- `sample.env` now lists `DNS_SERVERS` and `VITE_CARTO_API_KEY`.

## [0.5.0] - 2026-06-13

First stable release of the modernised stack.

### Changed

- Rebuilt on **TypeScript 6** (strict), **React 19**, **Vite 8**, **Tailwind CSS 4**,
  **ESLint 10**, **Prettier 3** and **Vitest 4**. The server now runs directly with
  [tsx](https://tsx.is) (no build step), and the former `src/server` + `src/client`
  split is now `server.ts` + `src/` + a shared `site.config.ts`.
- Replaced **axios** with the native `fetch` API (honouring `DAEMON_RPC_TIMEOUT`).
  Removed `bitcoin-core`, `mocha` and `chai`.
- Centralised all user-facing text and branding in `site.config.ts`.

### Added

- Light / dark mode toggle (persisted, no flash on load) with dark map tiles
  (CARTO Dark Matter) that follow the theme.
- `DNS_SERVERS` env var: reverse lookups fall back to public resolvers (default
  `1.1.1.1,8.8.8.8`) when the host's own resolver can't answer IPv6 `ip6.arpa` PTR queries.
- `dnsOverrides` in `site.config.ts`: force the reverse-DNS hostname of specific IPv4/IPv6
  addresses. IPv6 matching ignores case, leading zeros and `::` compression.
- Map marker pin configurable from `site.config.ts`.
- `.nvmrc` to pin the local Node version, and a `CLAUDE.md` for AI-assisted development.

### Removed

- CircleCI config — CI now runs solely on GitHub Actions (Node 20 / 22 / 24).

### Fixed

- IPv6 reverse DNS: `[v6]:port` addresses are unwrapped correctly and bare IPv6 is no longer
  corrupted, so PTR hostnames resolve. Transient resolver failures are no longer cached as
  permanent empty results, and lookups are bounded in concurrency.
- Dark mode now paints the whole viewport, not just the centred container — wide screens are
  no longer white at the sides.

[0.5.1]: https://github.com/ROZ-MOFUMOFU-ME/nodemap/releases/tag/v0.5.1
[0.5.0]: https://github.com/ROZ-MOFUMOFU-ME/nodemap/releases/tag/v0.5.0
