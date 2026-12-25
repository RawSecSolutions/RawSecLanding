import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { inlineScriptHashes, pagePolicy, withMetaPolicy } from '../../scripts/csp.mjs'

const code = "self.x = 'ñandú'"
const hash = `'sha256-${createHash('sha256').update(code).digest('base64')}'`
const html = `<html><head><script src="/a.js" async=""></script></head><body><script>${code}</script><script id="b">${code}</script><script type="application/ld+json">{"a":1}</script></body></html>`

describe('CSP de cada página', () => {
  it('autoriza una vez cada script escrito en la página y deja fuera archivos y datos', () => {
    expect(inlineScriptHashes(html)).toEqual([hash])
  })

  it('no deja correr scripts sueltos ni de otros sitios, salvo el contador de visitas de Cloudflare', () => {
    const script = (pagePolicy(html) as string).split('; ').find(rule => rule.startsWith('script-src'))
    expect(script).toBe(`script-src 'self' https://static.cloudflareinsights.com ${hash}`)
    expect(script).not.toMatch(/unsafe|\*/)
  })

  it('abre el paso a Google Analytics solo si está configurado', () => {
    expect(pagePolicy(html)).not.toContain('google')
    expect(pagePolicy(html, { analytics: true })).toContain('https://www.googletagmanager.com')
  })

  it('si va dentro de la página, queda antes del primer script', () => {
    const result = withMetaPolicy(html, pagePolicy(html)) as string
    expect(result.indexOf('Content-Security-Policy')).toBeLessThan(result.indexOf('<script'))
    expect(() => withMetaPolicy('<p>sin cabeza</p>', '')).toThrow()
  })
})
