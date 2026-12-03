import { classifyNotation } from './geology-data.ts'
import { formationAge } from './age-units.ts'
import { displayNotation } from './notation-display.ts'

export interface LegendEntry {
  key: string
  notation: string
  label: string
  color: string
  ageStartMa: number | null
}

export const MAX_LEGEND_ROWS = 60

const FALLBACK_COLOR = '#CCCCCC'

function toPercent(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function cmykToHex(c: unknown, m: unknown, j: unknown, n: unknown): string {
  const cc = toPercent(c)
  const mm = toPercent(m)
  const jj = toPercent(j)
  const nn = toPercent(n)
  if (cc === null || mm === null || jj === null || nn === null) return FALLBACK_COLOR
  const channel = (x: number): string =>
    Math.round(255 * (1 - x / 100) * (1 - nn / 100))
      .toString(16)
      .padStart(2, '0')
  return `#${channel(cc)}${channel(mm)}${channel(jj)}`
}

// Single place where the age of a formation is derived. The age unit sorts the
// formation; without one, the finer stage of the notation keeps its order.
function ageStartMaOf(notation: string, descr: string): number | null {
  return (
    formationAge(notation, descr).unit?.startMa ?? classifyNotation(notation).ageStartMa ?? null
  )
}

// Water and glaciers are not formations: BRGM lists them as entities.
export const HYDRO_NOTATION = /^(?:hydro|glb)/i

function compareEntries(
  a: LegendEntry & { raw: string },
  b: LegendEntry & { raw: string }
): number {
  if (a.ageStartMa !== null && b.ageStartMa !== null && a.ageStartMa !== b.ageStartMa) {
    return a.ageStartMa - b.ageStartMa
  }
  if (a.ageStartMa === null && b.ageStartMa !== null) return 1
  if (a.ageStartMa !== null && b.ageStartMa === null) return -1
  return a.raw.localeCompare(b.raw)
}

export function buildLegendEntries(
  features: ReadonlyArray<{ properties: Record<string, unknown> }>
): LegendEntry[] {
  const seen = new Map<string, LegendEntry & { raw: string }>()
  for (const { properties: p } of features) {
    const raw = typeof p.NOTATION === 'string' ? p.NOTATION : ''
    const label = typeof p.DESCR === 'string' ? p.DESCR : ''
    if ((!raw && !label) || HYDRO_NOTATION.test(raw)) continue
    const key = `${raw}\u0000${label}`
    if (seen.has(key)) continue
    seen.set(key, {
      key,
      raw,
      notation: displayNotation(raw),
      label,
      color: cmykToHex(p.C_FOND, p.M_FOND, p.J_FOND, p.N_FOND),
      ageStartMa: ageStartMaOf(raw, label),
    })
  }
  return [...seen.values()].sort(compareEntries).map(({ raw: _raw, ...entry }) => entry)
}

export function capEntries(
  entries: readonly LegendEntry[],
  max: number
): { shown: LegendEntry[]; hidden: number } {
  return { shown: entries.slice(0, max), hidden: Math.max(0, entries.length - max) }
}
