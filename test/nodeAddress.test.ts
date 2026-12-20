import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import request from 'supertest'

const records = vi.hoisted(() => ({ a: vi.fn(), aaaa: vi.fn() }))
vi.mock('node:dns', async (original) => {
  const dns = await original<typeof import('node:dns')>()
  return { ...dns, promises: { ...dns.promises, resolve4: records.a, resolve6: records.aaaa } }
})
const failure = (code: string) => Object.assign(new Error(code), { code })

// The name is read when the server starts, so this file starts its own copy with NODE_ADDRESS set.
let server: typeof import('../server')
beforeAll(async () => {
  records.a.mockResolvedValue(['1.2.3.4'])
  records.aaaa.mockResolvedValue(['2001:db8::5'])
  vi.stubEnv('NODE_ADDRESS', 'node.example.org:7586')
  server = await import('../server')
})
afterAll(async () => {
  await server.shutdownServer()
  vi.unstubAllEnvs()
})

describe('NODE_ADDRESS', () => {
  const name = '<br><span class="text-light">node.example.org</span>'
  const ownRows = async (): Promise<string[]> => {
    await server.updatePeerLocations()
    const res = await request(server.app).get('/peer-locations')
    const rows = (res.body.locations as { ip: string }[]).map((l) => l.ip)
    return rows.filter((ip) => ip.endsWith(name)).map((ip) => ip.slice(0, -name.length))
  }
  // 127.0.0.1 is what the daemon of the tests reports.
  const both = ['1.2.3.4:7586', '[2001:db8::5]:7586', '127.0.0.1:7586']

  it('lists the node under its name at both of its addresses', async () => {
    expect(await ownRows()).toEqual(both)
    expect(records.a).toHaveBeenCalledWith('node.example.org')
  })

  it('keeps an address while its lookup fails, and drops it when the record is gone', async () => {
    records.aaaa.mockRejectedValueOnce(failure('ETIMEOUT'))
    expect(await ownRows()).toEqual(both)
    records.aaaa.mockRejectedValueOnce(failure('ENODATA'))
    expect(await ownRows()).toEqual(['1.2.3.4:7586', '127.0.0.1:7586'])
    expect(await ownRows()).toEqual(both)
  })

  it('takes a name, or a name and a port, and nothing else', () => {
    const parse = server.parseNodeAddress
    expect(parse('node.example.org')).toEqual({ name: 'node.example.org', port: undefined })
    expect(parse(' node.example.org:7586\r')).toEqual({ name: 'node.example.org', port: 7586 })
    expect(parse('')).toEqual({ name: '' })
    expect(parse(undefined)).toEqual({ name: '' })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(parse('http://node.example.org')).toEqual({ name: '' })
    expect(parse('[2001:db8::5]:7586')).toEqual({ name: '' })
    expect(warn).toHaveBeenCalledTimes(2)
    warn.mockRestore()
  })
})

describe('ownAddresses', () => {
  const v4 = '1.2.3.4'
  const v6 = '2001:db8::5'

  it('adds the address that an old daemon does not report, with the right port', () => {
    // getinfo: one address, and the RPC port
    const reported = [{ address: '2001:DB8:0::5', port: 7585 }]
    expect(server.ownAddresses([v4, v6], reported, 7586)).toEqual([
      { address: v4, port: 7586 },
      { address: v6, port: 7586 },
    ])
  })

  it('gives the port of the name to every address, so the RPC port of getinfo never shows', () => {
    expect(server.ownAddresses([v4], [{ address: v6, port: 7585 }], 7586)).toEqual([
      { address: v4, port: 7586 },
      { address: v6, port: 7586 },
    ])
  })

  it('takes the port that the daemon reports when the name has none', () => {
    const reported = [
      { address: v4, port: 9401 },
      { address: v6, port: 9401 },
    ]
    expect(server.ownAddresses([v4, v6], reported)).toEqual(reported)
  })

  it('shows what the daemon reports, each address once, when there is no name', () => {
    const reported = [
      { address: v4, port: 9401 },
      { address: v4, port: 9402 },
      { address: v6, port: 9401 },
    ]
    expect(server.ownAddresses([], reported)).toEqual([reported[0], reported[2]])
    expect(server.ownAddresses([], [])).toEqual([])
  })
})
