import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build, preview } from 'vite'
import { chromium } from '@playwright/test'

// Build in an empty temporary folder. Never use a developer's real Supabase or upload credentials.
const directory = await mkdtemp(path.join(tmpdir(), 'study-check-'))
const app = {
  envFile: false,
  logLevel: 'error',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': '""',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '""',
  },
  build: { outDir: directory },
  preview: { host: '127.0.0.1', port: 4294 },
}
let server, browser
try {
  await build(app)
  server = await preview(app)
  const base = server.resolvedUrls.local[0].replace(/\/$/, '')
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await page.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort(),
  )
  const button = (name) => page.getByRole('button', { name, exact: true })
  const link = (name) => page.getByRole('link', { name, exact: true })
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor()
  const go = (url) => page.goto(base + url)
  const at = (url) => page.waitForURL(base + url)
  const narrow = async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(100)
    const width = await page.evaluate(() => document.documentElement.scrollWidth)
    assert.ok(width <= 391, 'Phone overflow at ' + page.url() + ' · width ' + width)
    await page.setViewportSize({ width: 1366, height: 900 })
  }
  const credentials = async (email, register = false, password = 'preview-12345') => {
    if (register) {
      await button('Register').first().click()
      await page.locator('input[autocomplete=name]').fill(email.split('@')[0])
    }
    await page.locator('input[type=email]').fill(email)
    await page.locator('input[type=password]').fill(password)
    await page.locator('form button[type=submit], form .auth-submit-btn').first().click()
  }
  const one = 'alpha@example.invalid',
    two = 'beta@example.invalid'
  await go('/session/create')
  await at('/auth')
  await see('Welcome back')
  await narrow()
  await credentials(one, true)
  await at('/session/create')
  await page.locator('#title').fill('Graph practice')
  await page.locator('#category').fill('Algorithms')
  await page.locator('#duration').fill('20')
  await page.locator('#goals').fill('Trace a graph\nSolve a problem')
  await page.locator('#tags').fill('Graph, #graph, Exam')
  await narrow()
  await page.evaluate(() => {
    window.testMarker = 42
  })
  await page.locator('form .submit-btn').click()
  await see('Graph practice')
  const address = new URL(page.url()).pathname
  assert.match(address, /^\/session\/[\da-f-]+$/)
  assert.equal(await page.evaluate(() => window.testMarker), 42)
  await narrow()
  await page.locator('#notes').fill('Review tomorrow')
  await page.getByLabel('Trace a graph').check()
  await button('Save notes and goals').click()
  await see('Saved')
  await button('Start').click()
  await button('Pause').waitFor()
  await page.reload()
  await button('Pause').click()
  await button('Resume').waitFor()
  assert.equal(await page.locator('#notes').inputValue(), 'Review tomorrow')
  assert.equal(await page.getByLabel('Trace a graph').isChecked(), true)
  await link('Edit').click()
  await page.locator('#title').fill('Revised graph practice')
  await button('Save Changes').click()
  await see('Revised graph practice')
  await button('Finish').click()
  await see('Session completed')
  await link('Dashboard').click()
  await see('20m')
  await narrow()
  await link('Profile').click()
  await page.locator('#name').fill('Alex')
  await button('Save name').click()
  await see('Name saved.')
  await narrow()
  await button('Sign Out').click()
  await at('/auth')
  await credentials(two, true)
  await see('Welcome back, beta')
  await go(address)
  await see('Session unavailable')
  await link('Profile').click()
  await button('Sign Out').click()
  await at('/auth')
  await credentials(one, false, 'bad-password')
  await page.getByRole('alert').waitFor()
  await credentials(one)
  await link('Dashboard').click()
  await see('Welcome back, Alex')
  await see('Revised graph practice')
  await button('Delete').click()
  await button('Confirm delete').click()
  await link('Plan your first block').waitFor()
  await page.reload()
  await link('Plan your first block').waitFor()
  await go('/unknown/page')
  await see('404')
  assert.deepEqual(errors, [])
  console.log('PASS · private deep link, account switching, CRUD, persistence, mobile layout and 404')
} finally {
  await browser?.close()
  await server?.close()
  await rm(directory, { recursive: true, force: true })
}
