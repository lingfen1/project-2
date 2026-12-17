import type { QuoteCheck } from '../lib/quotes'
import type { ContractFacts, DocumentKind, DraftProposal } from '../lib/schema'

export type Lang = 'zh' | 'en'
export interface Bilingual { zh: string; en: string }

/* ---------- Regions & courts ---------- */
export type RegionLevel = 'province' | 'city' | 'district'
export interface Region {
  code: string            // e.g. '110000', '110100', '110105'
  name: Bilingual
  level: RegionLevel
  parent?: string         // parent region code
}

export type CourtLevel = 'basic' | 'intermediate' | 'high' | 'supreme'
export interface Court {
  id: string              // e.g. 'bj-chaoyang'
  name: Bilingual         // 北京市朝阳区人民法院
  shortName: Bilingual    // 朝阳法院
  level: CourtLevel
  province: string        // region code
  city: string            // region code
  district?: string       // region code (basic courts)
  address: Bilingual
  phone: string
  postcode: string
  onlinePlatform: Bilingual   // 网上立案平台
  filingHours: Bilingual
  caseNoPrefix: string    // e.g. '京0105' -> (2025)京0105民初XXXX号
  specId: string          // RegionSpec id
  tags?: string[]
}

export interface RegionSpec {
  id: string              // e.g. 'spec-bj'
  regionCode: string      // province code
  name: Bilingual         // 北京市高级人民法院辖区格式规范
  basedOn: Bilingual      // 依据文件
  paper: Bilingual
  titleFont: Bilingual
  bodyFont: Bilingual
  margins: Bilingual
  lineSpacing: Bilingual
  copies: Bilingual
  signature: Bilingual    // 落款要求
  materials: Bilingual[]  // 立案材料清单
  onlinePlatform: Bilingual
  feePayment: Bilingual
  serviceAddressForm: boolean   // 是否需要送达地址确认书
  notes: Bilingual[]
}

/* ---------- Case types & law ---------- */
export type CaseCategory = 'contract' | 'lending' | 'labor' | 'family' | 'tort' | 'property' | 'company' | 'ip' | 'consumer'
export interface CaseType {
  id: string
  name: Bilingual          // 民间借贷纠纷
  category: CaseCategory
  cause: Bilingual         // 案由 (民事案件案由规定)
  description: Bilingual
  icon: string             // lucide icon name
  popular: boolean
  hasModelText: boolean    // 是否有最高法示范文本
  defaultClaims: Bilingual[]      // 支持占位符 {plaintiff} {defendant} {amount} {date} {court}
  factsTemplate: Bilingual        // 事实与理由模板，支持占位符
  timelineHints: Bilingual[]      // 案件过程提示节点
  suggestedEvidence: Bilingual[]
  statuteIds: string[]
  limitationYears: number
  jurisdictionRule: Bilingual
  requiredFields: string[]        // e.g. ['amount']
}

export interface Statute {
  id: string               // e.g. 'mfd-675'
  law: Bilingual           // 中华人民共和国民法典
  lawShort: Bilingual      // 民法典
  article: string          // 第六百七十五条
  articleNo: number
  chapter: Bilingual
  title: Bilingual
  text: Bilingual
  tags: string[]
  effectiveDate: string
}

export type CaseOutcome = 'plaintiff' | 'defendant' | 'partial' | 'settled' | 'withdrawn'
export interface LawCase {
  id: string
  caseNo: string           // (2024)京0105民初12345号
  title: Bilingual
  courtName: Bilingual
  courtId?: string
  province: string         // region code
  date: string             // ISO
  caseTypeId: string
  category: CaseCategory
  source: 'guiding' | 'typical' | 'public'
  amount?: number
  outcome: CaseOutcome
  summary: Bilingual
  facts: Bilingual
  holding: Bilingual
  keyPoints: Bilingual[]
  statuteIds: string[]
  tags: Bilingual[]
  views: number
  cited: number
}

/* ---------- Content ---------- */
export interface Guide {
  id: string
  title: Bilingual
  category: Bilingual
  readMinutes: number
  summary: Bilingual
  sections: { heading: Bilingual; body: Bilingual }[]
  updatedAt: string
  tags: string[]
}

export interface DocTemplate {
  id: string
  name: Bilingual
  category: Bilingual
  description: Bilingual
  usage: number
  fields: Bilingual[]
  body: string             // 中文正文模板（含占位符）
  basedOn: Bilingual
}

export interface Lawyer {
  id: string
  name: Bilingual
  title: Bilingual
  firm: Bilingual
  city: Bilingual
  years: number
  specialties: Bilingual[]
  bio: Bilingual
  rating: number
  cases: number
  avatar: string           // initials or seed
  languages: string[]
}

export interface FAQ { id: string; q: Bilingual; a: Bilingual; category: string }
export interface Testimonial { id: string; name: Bilingual; role: Bilingual; quote: Bilingual; city: Bilingual }
export interface PricingPlan {
  id: string; name: Bilingual; price: number; period: Bilingual; description: Bilingual
  features: Bilingual[]; highlighted: boolean; cta: Bilingual
}

/* ---------- Drafts (user data) ---------- */
export type PartyRole = 'plaintiff' | 'defendant' | 'third'
export type PartyKind = 'natural' | 'legal'
export interface Party {
  id: string
  role: PartyRole
  kind: PartyKind
  name: string
  gender?: '男' | '女'
  birthDate?: string
  ethnicity?: string
  idNumber?: string
  address: string
  serviceAddress?: string
  phone?: string
  legalRep?: string
  position?: string
  creditCode?: string
  isAgent?: boolean
}
export interface TimelineEvent { id: string; date: string; title: string; detail: string }
export interface EvidenceItem { id: string; name: string; source: string; purpose: string }
export type DraftStatus = 'draft' | 'ready' | 'filed' | 'closed'
export interface Draft {
  id: string
  title: string
  caseTypeId: string
  parties: Party[]
  region: { province: string; city: string; district: string }
  courtId: string
  claims: string[]
  amount: number
  facts: string
  timeline: TimelineEvent[]
  evidence: EvidenceItem[]
  statuteIds: string[]
  cause?: string
  intake?: DraftIntake
  /** Set once the draft has been synced to a signed-in account. */
  ownerId?: string
  /** Distinguishes retries from independent edits at the same clock time. */
  revision?: string
  status: DraftStatus
  createdAt: string
  updatedAt: string
  step: number
}

/* ---------- AI intake (contract-to-complaint) ---------- */
export interface IntakeFile { name: string; size: number; mediaType: string; kind: DocumentKind }
export interface DraftIntake {
  files: IntakeFile[]
  description: string
  cutoffDate: string
  facts: ContractFacts
  proposal: DraftProposal
  /** Result of checking each quoted clause against the files' text layer (absent on drafts made before this check existed). */
  quoteChecks?: QuoteCheck[]
  warnings: string[]
  model: string
  generatedAt: string
}
