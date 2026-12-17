import { MODELS } from './_lib/anthropic.js'
import { authMode } from './_lib/auth.js'
import { accessCodeRequired, handle, json } from './_lib/http.js'

export const MAX_INLINE_FILE_BYTES = 3 * 1024 * 1024

export const GET = handle(async () => json({
  models: MODELS,
  modelConfigured: !!process.env.ANTHROPIC_API_KEY || (process.env.DERUN_MOCK_MODEL === '1' && process.env.VERCEL_ENV !== 'production'),
  mockModel: process.env.DERUN_MOCK_MODEL === '1' && process.env.VERCEL_ENV !== 'production',
  authMode: authMode(),
  accessCodeRequired: authMode() === 'accessCode' && accessCodeRequired(),
  blobUploads: !!process.env.BLOB_READ_WRITE_TOKEN,
  maxInlineFileBytes: MAX_INLINE_FILE_BYTES,
}))
