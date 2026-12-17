import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { createServerModuleRunner, loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const SERVER_ENV = [
  'ANTHROPIC_API_KEY',
  'DRAFT_ACCESS_CODE',
  'BLOB_READ_WRITE_TOKEN',
  'SUPABASE_URL',
  'DERUN_MOCK_MODEL',
  'DERUN_MOCK_DELAY_MS',
]

/** Serves api/*.ts (Vercel Web-handler functions) from the Vite dev server so `pnpm dev` works without the Vercel CLI. */
function devApi(): Plugin {
  return {
    name: 'derun-dev-api',
    configureServer(server) {
      // Vitest also builds a Vite server; never copy real keys into a test process (live tests opt in with RUN_LIVE=1).
      if (process.env.VITEST) return
      const env = server.config.mode === 'test' ? {} : loadEnv(server.config.mode, server.config.root, '')
      for (const key of SERVER_ENV) if (env[key] && !process.env[key]) process.env[key] = env[key]
      const runner = createServerModuleRunner(server.environments.ssr)
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const match = /^\/api\/([a-z-]+)$/.exec(url.pathname)
        if (!match) return next()
        try {
          const mod = (await runner.import(`/api/${match[1]}.ts`)) as Record<string, unknown>
          const handler = mod[req.method ?? 'GET']
          if (typeof handler !== 'function') {
            res.statusCode = 405
            res.end()
            return
          }
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(chunk as Buffer)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v)
            else if (Array.isArray(v)) for (const x of v) headers.append(k, x)
          }
          const body = chunks.length ? Buffer.concat(chunks) : undefined
          const response = (await handler(
            new Request(url, { method: req.method, headers, body }),
          )) as Response
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          if (!response.body) {
            res.end()
            return
          }
          // Stream the body through so streamed functions (api/draft) reach the browser as they are written.
          const reader = response.body.getReader()
          res.on('close', () => {
            if (!res.writableEnded) reader.cancel().catch(() => undefined)
          })
          res.flushHeaders()
          try {
            for (;;) {
              const { done, value } = await reader.read()
              if (done) break
              res.write(value)
            }
          } finally {
            res.end()
          }
        } catch (e) {
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  build: {
    rolldownOptions: {
      output: { codeSplitting: { groups: [{ name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/ }] } },
    },
  },
  test: { include: ['src/**/*.test.ts', 'api/**/*.test.ts', 'test/**/*.test.ts'] },
})
