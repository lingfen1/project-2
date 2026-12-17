import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { Document, Paragraph, Packer } from 'docx'

// No paid model calls, storage uploads, developer credentials or real contracts.
process.env.DERUN_MOCK_MODEL = '1'
process.env.DERUN_MOCK_DELAY_MS = '1'
process.env.DRAFT_ACCESS_CODE = 'fixture'
process.env.ANTHROPIC_API_KEY = ''
process.env.SUPABASE_URL = ''
process.env.BLOB_READ_WRITE_TOKEN = ''
process.env.VERCEL_ENV = 'development'
const server = await createServer({
  mode: 'test',
  envFile: false,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 4429, open: false },
})
try {
  await server.listen()
  const base = server.resolvedUrls.local[0] + 'api/'
  const post = (route, body) =>
    fetch(base + route, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-access-code': 'fixture',
      },
      body: JSON.stringify(body),
    })
  const cfg = await (await fetch(base + 'config')).json()
  assert.equal(cfg.authMode, 'accessCode')
  assert.equal(cfg.modelConfigured, true)
  const doc = new Document({
    sections: [{ children: [new Paragraph('Fictional document for a local integration check.')] }],
  })
  const mediaType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  const data = (await Packer.toBuffer(doc)).toString('base64')
  const extraction = await post('extract', {
    files: [{ name: 'sample.docx', mediaType, data, kind: 'contract' }],
    description: 'Test',
  })
  const facts = await extraction.json()
  assert.equal(facts.usage?.model, 'mock', JSON.stringify(facts.error))
  const stream = await post('draft', {
    facts: facts.facts,
    parties: [
      { role: 'plaintiff', kind: 'natural', name: 'A' },
      { role: 'defendant', kind: 'natural', name: 'B' },
    ],
    description: 'Test',
    cutoffDate: '2026-12-10',
  })
  const events = (await stream.text())
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line))
  assert.ok(events.some((e) => e.type === 'delta'))
  assert.equal(events.at(-1).type, 'done')
  assert.equal(events.at(-1).usage.model, 'mock')
  console.log('PASS · DOCX upload, extraction and streamed draft with server-side fixtures')
} finally {
  await server.close()
}
