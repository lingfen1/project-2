import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { build, preview } from 'vite'
import { chromium } from 'playwright'

// Build in an empty temporary folder. Never use a developer's real Supabase or upload credentials.
const directory = await mkdtemp(path.join(tmpdir(), 'legal-check-'))
const app = {
  envFile: false,
  logLevel: 'error',
  define: {
    'import.meta.env.VITE_SUPABASE_URL': '""',
    'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': '""',
  },
  build: { outDir: directory },
  preview: { host: '127.0.0.1', port: 4293 },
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
      await button('注册').first().click()
      await page.locator('input[autocomplete=name]').fill(email.split('@')[0])
    }
    await page.locator('input[type=email]').fill(email)
    await page.locator('input[type=password]').fill(password)
    await page.locator('form button[type=submit], form .auth-submit-btn').first().click()
  }
  const one = 'alpha@example.invalid',
    two = 'beta@example.invalid'
  const main = page.locator('main')
  const profile = () => main.getByRole('link', { name: '个人资料', exact: true }).click()
  const logout = () => main.getByRole('button', { name: '退出', exact: true }).click()
  const dashboard = () => main.getByRole('link', { name: '我的案件', exact: true }).click()
  const saved = () => main.getByRole('status').filter({ hasText: '已保存' }).first().waitFor()
  await go('/generate?type=private-lending')
  await at('/login')
  await see('欢迎回来')
  await narrow()
  await credentials(one, true)
  await see('当事人信息')
  const address = new URL(page.url()).pathname
  assert.match(address, /^\/generate\/[\da-f-]+$/)
  await page.evaluate(() => {
    window.testMarker = 42
  })
  await button('填入示例数据').click()
  await button('下一步').click()
  await see('管辖法院与格式规范')
  await main.locator('select').first().selectOption('110000')
  await main.locator('select').nth(2).selectOption('110105')
  await button('下一步').click()
  await see('诉讼请求、案件过程与证据')
  await page.getByPlaceholder('300000').fill('3500')
  await main.locator('textarea.font-doc').fill('虚构练习资料')
  await button('下一步').click()
  await see('预览与导出')
  await main.locator('input').first().fill('测试文书一')
  await button('保存草稿').click()
  await saved()
  const download = page.waitForEvent('download')
  await button('导出 Word').click()
  assert.match((await download).suggestedFilename(), /\.docx$/)
  await button('完成').click()
  await at('/dashboard')
  assert.equal(await page.evaluate(() => window.testMarker), 42)
  await see('测试文书一')
  await narrow()
  await main.locator('article select').selectOption('filed')
  await saved()
  await button('复制').click()
  await see('测试文书一（副本）')
  await saved()
  await page.reload()
  await see('测试文书一（副本）')
  await main.locator('article').filter({ hasText: '副本' }).getByRole('button', { name: '删除' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '删除' }).click()
  await saved()
  assert.equal(await main.locator('article').count(), 1)
  await profile()
  await main.locator('input[name=name]').fill('用户甲')
  await main.locator('form button[type=submit]').click()
  await main.locator('form [role=status]').waitFor()
  await narrow()
  await logout()
  await at('/login')
  await credentials(two, true)
  await see('还没有案件')
  await go(address)
  await see('404')
  await profile()
  await logout()
  await at('/login')
  await credentials(one, false, 'wrong-password')
  await main.getByRole('alert').waitFor()
  await credentials(one)
  await profile()
  await dashboard()
  await see('测试文书一')
  assert.equal(await main.locator('article select').inputValue(), 'filed')
  await go('/generate/intake')
  await main.locator('input[type=file]').waitFor({ state: 'attached' })
  await go('/cases/missing')
  await see('404')
  await go('/unknown/page')
  await see('404')
  assert.deepEqual(errors, [])
  console.log('PASS · private deep link, account switching, CRUD, persistence, mobile layout and 404')
} finally {
  await browser?.close()
  await server?.close()
  await rm(directory, { recursive: true, force: true })
}
