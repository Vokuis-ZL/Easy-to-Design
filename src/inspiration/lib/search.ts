import { REGISTRY, type RegistryItem } from './registry/raw'

export interface SearchFilters {
  section: RegistryItem['section'] | 'all'
  category: 'all' | (string & {})
  engine: 'all' | (string & {})
  tag: 'all' | (string & {})
}

export const DEFAULT_FILTERS: SearchFilters = {
  section: 'all',
  category: 'all',
  engine: 'all',
  tag: 'all',
}

export interface RankedItem {
  item: RegistryItem
  score: number
}

function normalize(value: string): string {
  return value.toLowerCase().trim()
}

function scoreText(haystack: string, needle: string): number {
  if (!needle) return 0
  const index = haystack.indexOf(needle)
  if (index === -1) return 0
  if (index === 0) return 100
  if (haystack[index - 1] === ' ' || haystack[index - 1] === '-' || haystack[index - 1] === '/') {
    return 70
  }
  return 40
}

function scoreItem(item: RegistryItem, query: string): number {
  const zh = normalize(item.name.zh)
  const en = normalize(item.name.en)
  const descZh = normalize(item.description.zh)
  const descEn = normalize(item.description.en)
  const id = normalize(item.id)
  const tags = item.tags.map(normalize)
  const deps = item.deps.map(normalize)

  let score = 0
  if (zh === query || en === query || id === query) score += 1000
  score += scoreText(zh, query) * 1.2
  score += scoreText(en, query) * 1.2
  score += scoreText(id, query) * 0.8
  for (const tag of tags) {
    if (tag === query) score += 420
    else if (tag.includes(query)) score += 180
  }
  for (const dep of deps) {
    if (dep.includes(query)) score += 90
  }
  if (descZh.includes(query)) score += 140
  if (descEn.includes(query)) score += 140
  return score
}

export function matchesFilters(item: RegistryItem, filters: SearchFilters): boolean {
  if (filters.section !== 'all' && item.section !== filters.section) return false
  if (filters.category !== 'all' && item.category !== filters.category) return false
  if (filters.engine !== 'all' && !item.engines.includes(filters.engine as never)) return false
  if (filters.tag !== 'all' && !item.tags.includes(filters.tag)) return false
  return true
}

export function searchRegistry(
  query: string,
  filters: SearchFilters = DEFAULT_FILTERS,
  pool: RegistryItem[] = REGISTRY,
): RankedItem[] {
  const normalized = normalize(query)
  const filtered = pool.filter((item) => matchesFilters(item, filters))
  if (!normalized) return filtered.map((item) => ({ item, score: 0 }))
  const scored: RankedItem[] = []
  for (const item of filtered) {
    const score = scoreItem(item, normalized)
    if (score > 0) scored.push({ item, score })
  }
  scored.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id))
  return scored
}

export function localName(item: RegistryItem, locale: 'zh' | 'en'): string {
  return item.name[locale]
}

export function localDescription(item: RegistryItem, locale: 'zh' | 'en'): string {
  return item.description[locale]
}