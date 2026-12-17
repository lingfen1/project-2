import { regions } from '../data/regions'
import { courts } from '../data/courts'
import { regionSpecs } from '../data/specs'
import type { Court, Region, RegionSpec } from '../types'

const byCourtId = new Map(courts.map((c) => [c.id, c]))
const byCode = new Map(regions.map((r) => [r.code, r]))
export const provinces: Region[] = regions.filter((r) => r.level === 'province')
export function children(parent: string): Region[] {
  return regions.filter((r) => r.parent === parent)
}
export function region(code: string): Region | undefined {
  return byCode.get(code)
}
export function regionPath(code: string): Region[] {
  const out: Region[] = []
  let cur = byCode.get(code)
  while (cur) {
    out.unshift(cur)
    cur = cur.parent ? byCode.get(cur.parent) : undefined
  }
  return out
}
export function courtById(id: string): Court | undefined {
  return byCourtId.get(id)
}
export function specById(id: string): RegionSpec | undefined {
  return regionSpecs.find((s) => s.id === id)
}
export function specForCourt(court?: Court): RegionSpec | undefined {
  return court ? specById(court.specId) : undefined
}
export function specForProvince(code: string): RegionSpec | undefined {
  return regionSpecs.find((s) => s.regionCode === code)
}

export function courtsForRegion(province: string, city?: string, district?: string): Court[] {
  return courts
    .filter((c) => {
      if (c.province !== province) return false
      if (district) return c.district === district || (c.city === city && !c.district)
      if (city) return c.city === city
      return true
    })
    .sort((a, b) => levelRank(a.level) - levelRank(b.level))
}
export function levelRank(l: Court['level']): number {
  return { basic: 0, intermediate: 1, high: 2, supreme: 3 }[l]
}

const highThreshold: Record<string, number> = {
  '110000': 5e8,
  '310000': 5e8,
  '440000': 5e8,
  '320000': 5e8,
  '330000': 5e8,
  '120000': 3e8,
  '500000': 3e8,
  '370000': 3e8,
  '510000': 3e8,
  '420000': 3e8,
}
export function levelThreshold(province: string): number {
  return highThreshold[province] ?? 1e8
}

export interface Recommendation {
  court?: Court
  alternatives: Court[]
  level: Court['level']
  reasonKey: 'basic' | 'intermediate'
}
export function recommendCourt(
  province: string,
  city: string,
  district: string,
  amount: number,
): Recommendation {
  const list = courtsForRegion(province, city, district)
  const threshold = levelThreshold(province)
  const level: Court['level'] = amount >= threshold ? 'intermediate' : 'basic'
  const primary =
    list.find((c) => c.level === level && !c.tags?.length) ?? list.find((c) => c.level === 'basic') ?? list[0]
  return {
    court: primary,
    alternatives: list.filter((c) => c.id !== primary?.id),
    level,
    reasonKey: level === 'intermediate' ? 'intermediate' : 'basic',
  }
}
export function courtsCount(): { total: number; basic: number; intermediate: number; high: number } {
  return {
    total: courts.length,
    basic: courts.filter((c) => c.level === 'basic').length,
    intermediate: courts.filter((c) => c.level === 'intermediate').length,
    high: courts.filter((c) => c.level === 'high').length,
  }
}

const SUFFIX = /(特别行政区|壮族自治区|回族自治区|维吾尔自治区|自治区|自治州|自治县|地区|省|市|区|县|盟|旗)$/u
const sameName = (a: string, b: string) => a === b || a.replace(SUFFIX, '') === b.replace(SUFFIX, '')
function findIn(list: Region[], name: string | null | undefined): Region | undefined {
  const n = name?.trim()
  if (!n) return undefined
  return list.find((r) => r.name.zh === n) ?? list.find((r) => sameName(r.name.zh, n))
}
/** Resolves Chinese place names (e.g. 北京市 / null / 丰台区) to region codes. Municipalities have a single city child, which is taken implicitly. */
export function resolveRegionByNames(names: {
  province?: string | null
  city?: string | null
  district?: string | null
}): { province: string; city: string; district: string } {
  const province = findIn(provinces, names.province)
  if (!province) return { province: '', city: '', district: '' }
  const cities = children(province.code)
  let city = findIn(cities, names.city) ?? (cities.length === 1 ? cities[0] : undefined)
  let district = city ? findIn(children(city.code), names.district) : undefined
  if (!district && names.district) {
    for (const c of cities) {
      const d = findIn(children(c.code), names.district)
      if (d) {
        city = c
        district = d
        break
      }
    }
  }
  return { province: province.code, city: city?.code ?? '', district: district?.code ?? '' }
}
