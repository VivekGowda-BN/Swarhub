// Run after npm run build. Pass --live to also check production routing.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { publicPaths, site } from '../src/seo.js'
import { opportunities } from '../src/studio/opportunities.js'

const live = process.argv.includes('--live')
const privatePaths = ['/login', '/signup', '/auth/callback', '/forgot-password', '/reset-password',
  '/profile', '/preview/profile', '/dashboard', '/feed', '/compare']
async function get(path) {
  if (!live) {
    const file = path === '/' ? '/index.html' : publicPaths.includes(path) ? `${path}.html`
      : privatePaths.includes(path) ? '/workspace.html' : path
    return readFile(new URL(`../dist${file}`, import.meta.url), 'utf8')
  }
  const response = await fetch(site + path, { redirect: 'manual' })
  assert.equal(response.status, 200, path)
  if (publicPaths.includes(path)) assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /noindex/i)
  return response.text()
}

const robots = await get('/robots.txt')
assert.match(robots, /User-agent: \*\s+Allow: \//)
assert.ok(robots.includes(`Sitemap: ${site}/sitemap.xml`))
const sitemap = await get('/sitemap.xml')
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1])
assert.deepEqual(urls, publicPaths.map(path => site + path))
const titles = new Set()
for (const path of publicPaths) {
  const html = await get(path)
  assert.equal(html.match(/<h1\b/g)?.length, 1, path)
  assert.equal(html.match(/rel="canonical"/g)?.length, 1)
  assert.ok(html.includes(`rel="canonical" href="${site}${path}"`))
  assert.ok(html.includes(`property="og:url" content="${site}${path}"`))
  assert.match(html, /name="robots" content="index, follow/)
  assert.match(html, /name="description" content="[^"]+"/)
  titles.add(html.match(/<title[^>]*>([^<]+)<\/title>/)[1])
  const graph = JSON.parse(html.match(/type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph']
  assert.ok(graph.some(node => node.url === site + path && node.isPartOf))
  if (path === '/') {
    assert.ok(graph.some(node => node['@type'] === 'WebApplication' && node.name === 'SwarHub'))
    assert.ok(html.includes('What is SwarHub?'))
    for (const link of publicPaths) assert.ok(html.includes(`href="${link}"`))
  }
  if (path === '/opportunities') {
    for (const call of opportunities) assert.ok(html.includes(`href="${call.url.replaceAll('&', '&amp;')}"`))
  }
}
assert.equal(titles.size, publicPaths.length)
await Promise.all(privatePaths.map(async path => {
  const html = await get(path)
  assert.match(html, /name="robots" content="noindex/, path)
  assert.doesNotMatch(html, /rel="canonical"|application\/ld\+json/)
}))
console.log('PASS sitemap, public HTML, metadata, structured data, listing links and noindex pages')

if (live) {
  for (const [from, to] of [['/home', '/'], ['/index.html', '/'], ['/analyse', '/capture'],
    ['/capture.html', '/capture'], ['/opportunities.html', '/opportunities']]) {
    const response = await fetch(site + from, { redirect: 'manual' })
    assert.ok([301, 308].includes(response.status), from)
    assert.equal(new URL(response.headers.get('location'), site).href, site + to)
  }
  assert.equal((await fetch(`${site}/missing-seo-test`)).status, 404)
  const browser = await chromium.launch(process.env.BROWSER_PATH ? { executablePath: process.env.BROWSER_PATH } : { channel: 'chrome' })
  try {
    const page = await browser.newPage({ baseURL: site })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    for (const path of ['/capture', '/dashboard', '/opportunities', '/']) {
      await page.locator(`header a[href="${path}"]`).first().click()
      await page.waitForURL(site + path)
      if (publicPaths.includes(path)) {
        await page.locator(`link[rel=canonical][href="${site}${path}"]`).waitFor({ state: 'attached' })
        assert.equal(await page.locator('script[type="application/ld+json"]').count(), 1)
      } else {
        await page.locator('meta[name=robots][content^=noindex]').waitFor({ state: 'attached' })
        assert.equal(await page.locator('link[rel=canonical]').count(), 0)
      }
      assert.equal(await page.locator('head title').count(), 1)
      assert.match(await page.title(), /SwarHub/)
    }
    assert.deepEqual(errors, [])
    console.log('PASS live redirects, 404 response and browser metadata on navigation')
  } finally {
    await browser.close()
  }
}
