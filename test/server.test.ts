import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import {
  app,
  extractIp,
  ownUserAgent,
  reverseDnsLookup,
  shutdownServer,
  uniquePeers,
  updatePeerLocations,
} from '../server'

afterAll(async () => {
  await shutdownServer()
})

describe('GET /peer-locations', () => {
  it('responds with HTTP 200 and a locations array', async () => {
    const res = await request(app).get('/peer-locations')
    expect(res.status).toBe(200)
    expect(res.body).toHaveProperty('locations')
    expect(Array.isArray(res.body.locations)).toBe(true)
    expect(res.body).toHaveProperty('lastUpdated')
  })
})

describe('GET /peer-locations reverse DNS', () => {
  beforeAll(async () => {
    // Populate the cache deterministically before asserting on its contents.
    await updatePeerLocations()
  })

  it('appends the reverse-DNS hostname to IPv6 peers', async () => {
    const res = await request(app).get('/peer-locations')
    const ips: string[] = res.body.locations.map((loc: { ip: string }) => loc.ip)

    // Regression: IPv6 peers resolved their PTR but the hostname never reached the
    // table. The row must carry both the (bracketed) address and the hostname.
    const ipv6 = ips.find((ip) => ip.includes('2001:db8::1234'))
    expect(ipv6).toBeDefined()
    expect(ipv6).toContain('test-dns')
  })

  it('lists a node once even when getpeerinfo has several connections to it', async () => {
    const res = await request(app).get('/peer-locations')
    const ips: string[] = res.body.locations.map((loc: { ip: string }) => loc.ip)
    expect(ips.filter((ip) => ip.includes('203.0.113.5'))).toHaveLength(1)
    expect(ips.filter((ip) => /2001:db8::1234/i.test(ip))).toHaveLength(1)
    // The outbound connection (the node's own P2P port) is the one kept.
    expect(ips.find((ip) => ip.includes('203.0.113.5'))).toContain('203.0.113.5:8333')
  })

  it('does not list a mining pool’s block listener as a node', async () => {
    const res = await request(app).get('/peer-locations')
    const rows: { ip: string; userAgent: string }[] = res.body.locations
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.some((row) => row.ip.includes('198.51.100.7'))).toBe(false)
    expect(rows.some((row) => row.userAgent.includes('node-stratum'))).toBe(false)
  })

  it('appends the reverse-DNS hostname to IPv4 peers', async () => {
    const res = await request(app).get('/peer-locations')
    const ips: string[] = res.body.locations.map((loc: { ip: string }) => loc.ip)

    const ipv4 = ips.find((ip) => ip.includes('203.0.113.5'))
    expect(ipv4).toBeDefined()
    expect(ipv4).toContain('test-dns')
  })
})

describe('reverseDnsLookup PTR overrides (site.config.ts)', () => {
  it('applies an IPv4 override', async () => {
    expect(await reverseDnsLookup('1.1.1.1')).toBe('one.one.one.one')
  })

  it('applies an IPv6 override regardless of case / zero-compression / brackets', async () => {
    // site.config maps 2606:4700:4700::1111 -> one.one.one.one
    expect(await reverseDnsLookup('2606:4700:4700::1111')).toBe('one.one.one.one')
    expect(await reverseDnsLookup('2606:4700:4700:0:0:0:0:1111')).toBe('one.one.one.one')
    expect(await reverseDnsLookup('[2606:4700:4700::1111]:8333')).toBe('one.one.one.one')
  })

  it('falls through for addresses without an override', async () => {
    // In the test environment, non-overridden lookups return the mock hostname.
    expect(await reverseDnsLookup('203.0.113.5')).toBe('test-dns')
  })
})

describe('extractIp', () => {
  it('returns IPv4 unchanged', () => {
    expect(extractIp('1.2.3.4')).toBe('1.2.3.4')
  })

  it('strips the port from "ipv4:port"', () => {
    expect(extractIp('1.2.3.4:8333')).toBe('1.2.3.4')
  })

  it('strips the port from "host:port"', () => {
    expect(extractIp('example.com:8333')).toBe('example.com')
  })

  it('unwraps bracketed IPv6 with a port', () => {
    expect(extractIp('[2001:db8::1]:8333')).toBe('2001:db8::1')
  })

  it('unwraps bracketed IPv6 without a port', () => {
    expect(extractIp('[2001:db8::1]')).toBe('2001:db8::1')
  })

  // Regression: a bare IPv6 whose final group is all digits used to be mangled
  // into "2001:db8:" (the trailing group treated as a port), which broke reverse DNS.
  it('returns a bare IPv6 with an all-digit final group unchanged', () => {
    expect(extractIp('2001:db8::1')).toBe('2001:db8::1')
    expect(extractIp('2001:4860:4860::8888')).toBe('2001:4860:4860::8888')
    expect(extractIp('fe80::1')).toBe('fe80::1')
    expect(extractIp('::1')).toBe('::1')
  })

  it('is idempotent (re-extracting an already bare address is a no-op)', () => {
    expect(extractIp(extractIp('[2001:db8::1]:8333'))).toBe('2001:db8::1')
    expect(extractIp(extractIp('1.2.3.4:8333'))).toBe('1.2.3.4')
  })

  it('returns an empty string for falsy input', () => {
    expect(extractIp('')).toBe('')
    expect(extractIp(undefined)).toBe('')
  })
})

describe('uniquePeers', () => {
  const peer = (addr: string, startingheight: number, inbound?: boolean) => ({
    addr,
    subver: '/Satoshi:0.21.0/',
    version: 70016,
    startingheight,
    inbound,
  })

  it('keeps one entry per address, preferring the outbound connection', () => {
    const peers = [peer('1.2.3.4:40000', 30, true), peer('1.2.3.4:8333', 10, false)]
    expect(uniquePeers(peers)).toEqual([peers[1]])
  })

  it('prefers a connection of unknown direction (old daemons) over a known inbound one', () => {
    const peers = [peer('1.2.3.4:40000', 30, true), peer('1.2.3.4:8333', 10)]
    expect(uniquePeers(peers)).toEqual([peers[1]])
  })

  it('otherwise keeps the newest connection (highest starting height)', () => {
    const peers = [peer('1.2.3.4:40000', 10, true), peer('1.2.3.4:40001', 20, true)]
    expect(uniquePeers(peers)).toEqual([peers[1]])
  })

  it('treats IPv6 spellings of one address as the same node', () => {
    const peers = [peer('[2001:db8::1]:8333', 10), peer('[2001:DB8:0:0::1]:40000', 20)]
    expect(uniquePeers(peers)).toHaveLength(1)
  })

  it('keeps the order of first appearance and distinct nodes', () => {
    const peers = [peer('5.6.7.8:8333', 1), peer('1.2.3.4:8333', 1), peer('5.6.7.8:40000', 2)]
    expect(uniquePeers(peers).map((p) => p.addr)).toEqual(['5.6.7.8:40000', '1.2.3.4:8333'])
  })

  it('leaves out a mining pool’s block listener, which is not a node', () => {
    const listener = { ...peer('5.6.7.8:40000', 0, true), subver: '/node-stratum/' }
    const peers = [peer('1.2.3.4:8333', 10, false), listener]
    expect(uniquePeers(peers)).toEqual([peers[0]])
  })

  it('still lists a node that shares its address with a pool’s block listener', () => {
    // The listener must not take the address, whichever comes first and whatever its direction.
    const node = peer('5.6.7.8:40001', 10, true)
    const listener = { ...peer('5.6.7.8:8333', 0, false), subver: '/node-stratum/' }
    expect(uniquePeers([listener, node])).toEqual([node])
    expect(uniquePeers([node, listener])).toEqual([node])
  })

  it('keeps a node that connected at height 0 (it was syncing)', () => {
    const peers = [peer('1.2.3.4:40000', 0, true)]
    expect(uniquePeers(peers)).toEqual(peers)
  })

  it('drops connections to our own addresses (the local entry shows them)', () => {
    const peers = [peer('1.2.3.4:8333', 1), peer('[2001:db8::1]:8333', 1)]
    expect(uniquePeers(peers, ['1.2.3.4']).map((p) => p.addr)).toEqual(['[2001:db8::1]:8333'])
    expect(uniquePeers(peers, ['2001:DB8::1']).map((p) => p.addr)).toEqual(['1.2.3.4:8333'])
  })
})

describe('ownUserAgent', () => {
  const peers = [
    { addr: '1.2.3.4:7586', subver: '/Antenna:0.8.9.9/', version: 60007, startingheight: 1 },
    { addr: '5.6.7.8:8333', subver: '/Satoshi:0.8.6(comment)/', version: 70001, startingheight: 1 },
  ]
  const info = (extra: object) => ({ localaddresses: [], ...extra })

  it('uses getnetworkinfo’s subversion as is', () => {
    expect(ownUserAgent(info({ subversion: '/Satoshi:27.0.0/' }), peers)).toBe('/Satoshi:27.0.0/')
  })

  it('rebuilds the user agent from a peer on the same version (getinfo build string)', () => {
    expect(ownUserAgent(info({ buildVersion: 'v0.8.9.9-95338c8-dirty' }), peers)).toBe(
      '/Antenna:0.8.9.9/',
    )
  })

  it('reads a numeric getinfo version (CLIENT_VERSION) too', () => {
    expect(ownUserAgent(info({ buildVersion: 80600 }), peers)).toBe('/Satoshi:0.8.6/')
  })

  it('without a peer on the same version, shows the version without the build suffix', () => {
    expect(ownUserAgent(info({ buildVersion: 'v0.9.1.0-abc1234-dirty' }), peers)).toBe('v0.9.1.0')
  })

  it('does not treat dots in the version as wildcards', () => {
    const other = [{ ...peers[0], subver: '/Antenna:0x8x9x9/' }]
    expect(ownUserAgent(info({ buildVersion: 'v0.8.9.9' }), other)).toBe('v0.8.9.9')
  })
})
