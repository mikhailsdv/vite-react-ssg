import { JSDOM } from 'jsdom'
import { describe, expect, it } from 'vitest'
import { renderPreloadLinks } from '../../src/node/preload-links'

const TEMPLATE = '<!doctype html><html><head></head><body></body></html>'

function getLinks(html: string) {
  const { document } = new JSDOM(html).window
  return Array.from(document.head.querySelectorAll('link')).map(link => ({
    rel: link.getAttribute('rel'),
    href: link.getAttribute('href'),
    as: link.getAttribute('as'),
    type: link.getAttribute('type'),
    crossOrigin: link.getAttribute('crossorigin'),
  }))
}

function render(assets: string[], template = TEMPLATE, metaAttributes: string[] = []) {
  return renderPreloadLinks(template, metaAttributes, new Set(assets))
}

describe('renderPreloadLinks', () => {
  it('emits modulepreload for .js assets', () => {
    expect(getLinks(render(['/assets/app.js']))).toEqual([
      { rel: 'modulepreload', href: '/assets/app.js', as: null, type: null, crossOrigin: '' },
    ])
  })

  it('emits stylesheet for .css assets', () => {
    expect(getLinks(render(['/assets/app.css']))).toEqual([
      { rel: 'stylesheet', href: '/assets/app.css', as: null, type: null, crossOrigin: '' },
    ])
  })

  it('emits preload/font for woff2 assets', () => {
    expect(getLinks(render(['/assets/font.woff2']))).toEqual([
      { rel: 'preload', href: '/assets/font.woff2', as: 'font', type: 'font/woff2', crossOrigin: '' },
    ])
  })

  it('emits preload/image for png assets', () => {
    expect(getLinks(render(['/assets/hero.png']))).toEqual([
      { rel: 'preload', href: '/assets/hero.png', as: 'image', type: null, crossOrigin: '' },
    ])
  })

  it('ignores unknown asset types', () => {
    expect(getLinks(render(['/assets/data.txt']))).toEqual([])
  })

  it('does not duplicate links that already exist in the template head', () => {
    const template = TEMPLATE.replace('</head>', '<link rel="modulepreload" href="/assets/app.js"></head>')
    expect(render(['/assets/app.js'], template)).toBe(template)
  })

  it('does not duplicate links rendered by the page itself', () => {
    const meta = ['<link data-rh="true" rel="preload" as="image" href="/assets/hero.png"/>']
    expect(render(['/assets/hero.png'], TEMPLATE, meta)).toBe(TEMPLATE)
  })

  it('ignores links and head end tags inside comments and scripts', () => {
    const template = TEMPLATE.replace(
      '</head>',
      '<!-- <link href="/assets/app.js"></head> --><script>const a = \'<link href="/assets/app.js"></head>\'</script></head>',
    )
    const html = render(['/assets/app.js'], template)
    expect(html).toContain('</script><link rel="modulepreload" crossorigin="" href="/assets/app.js"></head><body>')
    expect(getLinks(html)).toHaveLength(1)
  })

  it('inserts links before body when the head end tag is omitted', () => {
    expect(getLinks(render(['/assets/app.js'], '<html><head><title>a</title><body></body></html>'))).toHaveLength(1)
  })

  it('escapes hrefs', () => {
    expect(getLinks(render(['/assets/a&b".js']))[0].href).toBe('/assets/a&b".js')
  })

  it('preloads only the best format of a font', () => {
    const links = getLinks(render(['/f/Inter-abcd1234.ttf', '/f/Inter-abcd5678.woff2']))
    expect(links.map(link => link.href)).toEqual(['/f/Inter-abcd5678.woff2'])
  })

  it('handles a mix of asset types', () => {
    const assets = [
      '/assets/app.js',
      '/assets/app.css',
      '/assets/font.woff',
      '/assets/icon.svg',
    ]
    const rels = getLinks(render(assets)).map(l => l.rel).sort()
    expect(rels).toEqual(['modulepreload', 'preload', 'preload', 'stylesheet'])
  })
})
