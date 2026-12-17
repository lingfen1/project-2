import type { QuoteCheck } from './quotes'
import { readNdjson, type DraftStreamEvent } from './stream'
import type { ContractFacts, DocumentKind, DraftProposal } from './schema'
import type { Party } from '../types'
import { accessToken } from './auth'

export interface ServiceConfig {
  models: { extract: string; draft: string }
  modelConfigured: boolean
  mockModel?: boolean
  authMode: 'supabase' | 'accessCode'
  accessCodeRequired: boolean
  blobUploads: boolean
  maxInlineFileBytes: number
}
export interface Usage {
  model: string
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
}
export interface PreparedFile {
  name: string
  mediaType: string
  size: number
  kind: DocumentKind
  data?: string
  url?: string
}

export class ApiError extends Error {
  status: number
  detail: string | undefined
  constructor(status: number, message: string, detail?: string) {
    super(message)
    this.status = status
    this.detail = detail
  }
}

const EXT_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
}
export const ACCEPTED_TYPES = Object.values(EXT_TYPES)
export const ACCEPT_ATTR = '.pdf,.docx,.jpg,.jpeg,.png,.webp'
export const MAX_FILES = 5
export const MAX_INLINE_TOTAL_BYTES = 3_200_000

export function mediaTypeOf(file: File): string {
  if (ACCEPTED_TYPES.includes(file.type)) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXT_TYPES[ext] ?? ''
}

async function send(path: string, init: RequestInit & { accessCode?: string } = {}): Promise<Response> {
  const { accessCode, ...rest } = init
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  const token = await accessToken()
  if (token) headers.authorization = `Bearer ${token}`
  else if (accessCode) headers['x-access-code'] = accessCode
  const res = await fetch(path, { ...rest, headers })
  if (!res.ok) {
    const text = await res.text()
    let body: Record<string, unknown> = {}
    try {
      body = text ? (JSON.parse(text) as Record<string, unknown>) : {}
    } catch {
      /* non-JSON error page */
    }
    throw new ApiError(
      res.status,
      typeof body.error === 'string' ? body.error : `请求失败（${res.status}）`,
      typeof body.detail === 'string' ? body.detail : undefined,
    )
  }
  return res
}

async function request<T>(path: string, init: RequestInit & { accessCode?: string } = {}): Promise<T> {
  const text = await (await send(path, init)).text()
  try {
    return (text ? JSON.parse(text) : {}) as T
  } catch {
    throw new ApiError(502, '服务返回了无法解析的数据')
  }
}

export const getConfig = () => request<ServiceConfig>('/api/config')

function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '')
    reader.onerror = () => reject(reader.error ?? new Error('read failed'))
    reader.readAsDataURL(file)
  })
}

/** Small files travel inline as base64; larger ones go through Vercel Blob when the server has it enabled. */
export async function prepareFiles(
  files: File[],
  kinds: DocumentKind[],
  config: ServiceConfig,
  accessCode: string,
): Promise<PreparedFile[]> {
  const out: PreparedFile[] = []
  let inlineTotal = 0
  for (const [i, file] of files.entries()) {
    const kind = kinds[i] ?? 'other'
    const mediaType = mediaTypeOf(file)
    if (!mediaType) throw new ApiError(400, `不支持的文件类型：${file.name}`)
    const inline = file.size <= config.maxInlineFileBytes && inlineTotal + file.size <= MAX_INLINE_TOTAL_BYTES
    if (inline) {
      inlineTotal += file.size
      out.push({ name: file.name, mediaType, size: file.size, kind, data: await toBase64(file) })
      continue
    }
    if (!config.blobUploads)
      throw new ApiError(
        413,
        `${file.name} 过大：未启用大文件上传时，单份文件不超过 ${Math.round(config.maxInlineFileBytes / 1024 / 1024)} MB，合计不超过 3 MB`,
      )
    const { upload } = await import('@vercel/blob/client')
    const blob = await upload(file.name, file, {
      access: 'private',
      handleUploadUrl: '/api/upload',
      clientPayload: (await accessToken()) ?? accessCode,
      contentType: mediaType,
    })
    out.push({ name: file.name, mediaType, size: file.size, kind, url: blob.url })
  }
  return out
}

/** Best-effort removal of uploaded files when the flow stops before the server could delete them. */
export async function deleteUploads(files: PreparedFile[], accessCode: string): Promise<void> {
  const urls = files.map((f) => f.url).filter((u): u is string => !!u)
  if (!urls.length) return
  try {
    await send('/api/upload', {
      method: 'DELETE',
      body: JSON.stringify({ urls }),
      accessCode,
      keepalive: true,
    })
  } catch {
    /* the scheduled sweep catches what this misses */
  }
}

export function extractContract(
  files: PreparedFile[],
  description: string,
  accessCode: string,
  signal?: AbortSignal,
) {
  return request<{ facts: ContractFacts; usage: Usage; quoteChecks: QuoteCheck[] }>('/api/extract', {
    method: 'POST',
    body: JSON.stringify({
      files: files.map(({ name, mediaType, kind, data, url }) => ({ name, mediaType, kind, data, url })),
      description,
    }),
    accessCode,
    signal,
  })
}

/** Streams the drafting call; `onText` receives the model's JSON so far, which `partialStringArray` can show paragraphs from. */
export async function draftComplaint(
  input: {
    facts: ContractFacts
    parties: Party[]
    description: string
    cutoffDate: string
    caseTypeId?: string | null
  },
  accessCode: string,
  signal?: AbortSignal,
  onText?: (text: string) => void,
): Promise<{ proposal: DraftProposal; usage: Usage }> {
  const res = await send('/api/draft', { method: 'POST', body: JSON.stringify(input), accessCode, signal })
  if (!res.body) throw new ApiError(502, '起草服务未返回数据')
  let text = ''
  for await (const event of readNdjson<DraftStreamEvent>(res.body)) {
    if (event.type === 'delta') {
      text += event.text
      onText?.(text)
    } else if (event.type === 'error') throw new ApiError(event.status, event.error, event.detail)
    else if (event.type === 'done') return { proposal: event.proposal, usage: event.usage }
  }
  throw new ApiError(502, '起草服务中断，请重试')
}
