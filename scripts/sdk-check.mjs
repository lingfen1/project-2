import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build, preview } from 'vite'
import { chromium } from 'playwright'

// Exercise the real Supabase client against isolated browser responses.
// No data leaves the browser. The separate SQL test checks actual Postgres policies.
const directory = await mkdtemp(path.join(tmpdir(), 'legal-sdk-'))
const endpoint = 'https://mock-project.supabase.invalid'
const app = {
  envFile: false,
  logLevel: 'error',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(endpoint),
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_test'),
  },
  build: { outDir: directory },
  preview: { host: '127.0.0.1', port: 4393 },
}
const owner = '11111111-1111-4111-8111-111111111111'
const email = 'owner@example.invalid'
const user = {
  id: owner,
  email,
  aud: 'authenticated',
  role: 'authenticated',
  user_metadata: { display_name: 'Example' },
  app_metadata: { provider: 'email' },
  created_at: new Date().toISOString(),
}
const expiry = Math.floor(Date.now() / 1000) + 3600
const encode = (v) => Buffer.from(JSON.stringify(v)).toString('base64url')
const token = [
  encode({ alg: 'HS256', typ: 'JWT' }),
  encode({ sub: owner, aud: 'authenticated', exp: expiry }),
  encode('dummy'),
].join('.')
const session = {
  user,
  access_token: token,
  refresh_token: 'fixture',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: expiry,
}
const calls = []
let record = null
let failOnce = false

/** Return public API shapes only. Assert that each resource request carries the right scope. */
async function respond(route) {
  const req = route.request(),
    method = req.method()
  const url = new URL(req.url()),
    name = url.pathname
  const send = (json, status = 200) => route.fulfill({ status, json })
  if (method === 'OPTIONS') return route.fulfill({ status: 204 })
  if (name.endsWith('/signup')) return send(user)
  if (name.endsWith('/token')) return send(session)
  if (name.endsWith('/user')) return send(user)
  if (name.endsWith('/logout')) return route.fulfill({ status: 204 })
  if (name !== '/rest/v1/drafts') return send({}, 404)
  assert.equal(req.headers().authorization, 'Bearer ' + token)
  calls.push(method)
  if (method !== 'POST') assert.equal(url.searchParams.get('user_id'), 'eq.' + owner)
  if (method === 'GET') return send(record ? [record] : [])
  if (method === 'POST') {
    const body = req.postDataJSON()
    assert.equal(body.user_id, owner)
    const now = new Date().toISOString()
    record = { id: '22222222-2222-4222-8222-222222222222', created_at: now, updated_at: now, ...body }
  } else {
    assert.equal(url.searchParams.get('id'), 'eq.' + record.id)
    assert.equal(url.searchParams.get('updated_at'), 'eq.' + record.updated_at)
    if (failOnce) {
      failOnce = false
      return send({ message: 'Injected failure', code: 'MOCK' }, 400)
    }
    if (method === 'PATCH') record = { ...record, ...req.postDataJSON() }
  }
  const result = record
  if (method === 'DELETE') record = null
  return send([result])
}
let server, browser
try {
  await build(app)
  server = await preview(app)
  const base = server.resolvedUrls.local[0].replace(/\/$/, '')
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined })
  const page = await browser.newPage()
  page.setDefaultTimeout(6500)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await page.route('**/*', async (route) => {
    const url = route.request().url()
    if (url.startsWith(base + '/')) return route.continue()
    if (!url.startsWith(endpoint + '/')) return route.abort()
    try {
      await respond(route)
    } catch (error) {
      console.error(error.message)
      errors.push(error.message)
      await route.abort()
    }
  })
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const see = (text) => page.getByText(text, { exact: true }).first().waitFor()
  await page.goto(base + '/dashboard')
  await page.waitForURL(base + '/login')
  const submit = async () => {
    await page.locator('input[type=email]').fill(email)
    await page.locator('input[type=password]').fill('mock-only-password')
    await page.locator('form button[type=submit], form .auth-submit-btn').first().click()
  }
  await button('注册').click()
  await page.locator('input[autocomplete=name]').fill('Example')
  await submit()
  await see('请查收邮件')
  assert.equal(calls.length, 0)
  await button('返回登录').click()
  await submit()
  await see('还没有案件')
  await button('新建起诉状').click()
  await see('选择案由')
  await button('保存草稿').click()
  await page.locator('main [role=status]').filter({ hasText: '已保存' }).waitFor()
  await page.reload()
  await see('选择案由')
  await page.locator('main nav').getByText('我的案件').click()
  failOnce = true
  await page.locator('article select').selectOption('filed')
  await button('重试保存').click()
  await page.locator('main [role=status]').filter({ hasText: '已保存' }).waitFor()
  assert.equal(record.status, 'filed')
  await button('删除').click()
  await page.getByRole('dialog').getByRole('button', { name: '删除' }).click()
  await see('还没有案件')
  await page.locator('main nav').getByText('个人资料').click()
  await page.locator('main').getByRole('button', { name: '退出' }).click()
  await page.waitForURL(base + '/login')
  assert.equal(record, null)
  for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) assert.ok(calls.includes(method), method)
  assert.deepEqual(errors, [])
  console.log(
    'PASS · Supabase SDK with mocked HTTP, email confirmation, login, reload, owner filters, CRUD and sign out',
  )
} finally {
  await browser?.close()
  await server?.close()
  await rm(directory, { recursive: true, force: true })
}
