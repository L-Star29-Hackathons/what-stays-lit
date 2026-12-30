import { chromium, webkit } from 'playwright'
import { preview } from 'vite'
import { mkdir } from 'node:fs/promises'
export async function fixture() {
  await mkdir('.test-artifacts', { recursive: true })
  const server = await preview({ base: '/WhatStaysLit/', preview: { port: 4219, host: '127.0.0.1' } })
  const url = server.resolvedUrls.local[0]
  const browser = process.env.TEST_WEBKIT
    ? await webkit.launch()
    : await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url() + ' ' + r.status())
  })
  page.on('request', (r) => {
    if (r.url().startsWith('http') && !r.url().startsWith(url)) errors.push(r.url())
  })
  page.setDefaultTimeout(4000)
  const shot = async (name, options = {}) => {
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: '.test-artifacts/' + name + '.png', ...options })
  }
  const close = async () => {
    await browser.close()
    await server.close()
  }
  return { browser, page, errors, url, shot, close }
}
