import type { ComponentType } from 'react'
import { CATEGORY_BY_ID, type Bilingual, type Engine, type Section } from './types'

/**
 * Eager glob over every content file.
 *
 *  The path is **relative**, and that is load-bearing. Upstream this was the
 * project-root absolute `/src/content/**`, which Vite resolves against the repo root.
 * Pointed at ETD's root it matches nothing, so the registry would come up **empty** —
 * every list simply renders zero items, with no error anywhere. Hence the explicit
 * `../../content/**` (this file lives at `src/inspiration/lib/registry/`).
 */
const modules = import.meta.glob<{ default: unknown }>('../../content/**/*.tsx', {
  eager: true,
})

export interface RegistryItem {
  id: string
  name: Bilingual
  description: Bilingual
  category: string
  section: Section
  tags: string[]
  engines: Engine[]
  deps: string[]
  demo: ComponentType
  sourceKey: string
}

function normalizeKey(key: string): string {
  return key.startsWith('/') ? key.slice(1) : key
}

function isDraft(value: unknown): value is RegistryItem {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.id === 'string' &&
    typeof record.category === 'string' &&
    typeof record.demo === 'function'
  )
}

const items: RegistryItem[] = []
const seen = new Set<string>()

for (const [rawKey, moduleValue] of Object.entries(modules)) {
  const list = (moduleValue as { default?: unknown }).default
  if (!Array.isArray(list)) continue
  const sourceKey = normalizeKey(rawKey)
  for (const draft of list) {
    if (!isDraft(draft)) continue
    const category = CATEGORY_BY_ID.get(draft.category)
    if (!category) continue
    const id = `${category.section}/${draft.id}`
    if (seen.has(id)) {
      throw new Error(`Duplicate registry id: ${id} in ${sourceKey}`)
    }
    seen.add(id)
    items.push({ ...draft, id, section: category.section, sourceKey })
  }
}

items.sort((a, b) => {
  if (a.section !== b.section) return a.section.localeCompare(b.section)
  if (a.category !== b.category) return a.category.localeCompare(b.category)
  return a.id.localeCompare(b.id)
})

export const REGISTRY: RegistryItem[] = items

export const REGISTRY_BY_ID = new Map(items.map((item) => [item.id, item]))

export const ALL_TAGS: string[] = [
  ...new Set(items.flatMap((item) => item.tags)),
].sort((a, b) => a.localeCompare(b))

export const ALL_ENGINES: Engine[] = [
  ...new Set(items.flatMap((item) => item.engines)),
]

export function itemsBySection(section: Section): RegistryItem[] {
  return REGISTRY.filter((item) => item.section === section)
}

export function countsBySection(): Record<Section, number> {
  return {
    motion: REGISTRY.filter((item) => item.section === 'motion').length,
    components: REGISTRY.filter((item) => item.section === 'components').length,
    recipes: REGISTRY.filter((item) => item.section === 'recipes').length,
  }
}