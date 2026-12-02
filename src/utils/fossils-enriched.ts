import { FOSSIL_CANONICAL } from './geology-data.ts'
import type { FossilGroups } from './geology-data.ts'

type EnrichedEntry = {
  groups: Record<string, string[]>
  by_notation?: Record<string, Record<string, string[]>>
  sources: string[]
}
type EnrichedJson = {
  generated: string
  by_carte: Record<string, EnrichedEntry>
}

const MAX_TERMS = 12

let cache: Promise<EnrichedJson> | null = null

function loadEnrichedData(): Promise<EnrichedJson> {
  if (!cache) {
    cache = import('../config/fossils-enriched.json').then((m) => m.default as EnrichedJson)
  }
  return cache
}

export function prefetchEnrichedFossils(): void {
  loadEnrichedData()
}

// notation: when the sheet's notice text has a paragraph attributed to this
// exact NOTATION code (by_notation), use that instead of the sheet-wide
// groups: avoids bleeding fossils from other formations described in the
// same BRGM notice. Falls back to sheet-level groups when no per-formation
// match exists (most formations, or sheets processed before this existed).
// sheetKey: 4-digit BRGM sheet number (e.g. "0479") found from the clicked
// position, or '' when no sheet is known.
export async function getEnrichedFossils(
  sheetKey: string,
  notation?: string
): Promise<FossilGroups> {
  const data = await loadEnrichedData()
  const entry = sheetKey ? (data.by_carte[sheetKey] ?? null) : null
  if (!entry) return {}
  const source = (notation && entry.by_notation?.[notation]) || entry.groups
  const out: FossilGroups = {}
  for (const [group, terms] of Object.entries(source)) {
    const mapped = [...terms].map((t) => FOSSIL_CANONICAL[t] ?? t)
    const deduped = [...new Set(mapped)]
    out[group] = deduped.slice(0, MAX_TERMS)
  }
  return out
}

export function mergeFossils(
  extracted: FossilGroups,
  enriched: FossilGroups
): {
  merged: FossilGroups
  enrichedSet: Set<string>
} {
  const merged: FossilGroups = { ...extracted }
  const enrichedSet = new Set<string>()

  for (const [group, terms] of Object.entries(enriched)) {
    const existing = new Set(extracted[group] ?? [])
    const newTerms = terms.filter((t) => !existing.has(t))
    newTerms.forEach((t) => enrichedSet.add(t))
    if (newTerms.length === 0 && !merged[group]) continue
    if (!merged[group]) {
      merged[group] = newTerms.slice(0, MAX_TERMS)
    } else {
      merged[group] = [...new Set([...merged[group], ...newTerms])].slice(0, MAX_TERMS)
    }
  }

  return { merged, enrichedSet }
}
