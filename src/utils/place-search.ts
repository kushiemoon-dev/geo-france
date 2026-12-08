import type { Sheet } from '../config/notices.ts'

export interface Place {
  label: string
  kind: string
  lng: number
  lat: number
}

const IGN_COMPLETION = 'https://data.geopf.fr/geocodage/completion/'

export const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Regions whose name starts with, then merely contains, the query (hyphens count as spaces). */
export function searchRegions<T extends { name: string }>(
  regions: readonly T[],
  query: string
): T[] {
  const q = fold(query.trim()).replace(/-/g, ' ')
  if (q.length < 2) return []
  const name = (r: T): string => fold(r.name).replace(/-/g, ' ')
  const starts = regions.filter((r) => name(r).startsWith(q))
  const inside = regions.filter((r) => !starts.includes(r) && name(r).includes(q))
  return [...starts, ...inside]
}

/** Sheets whose name starts with, then merely contains, the query (or whose number starts with it). */
export function searchSheets(sheets: readonly Sheet[], query: string, max: number): Sheet[] {
  const q = fold(query.trim())
  if (q.length < 2) return []
  const starts = sheets.filter((s) => fold(s.name).startsWith(q) || s.sheet.startsWith(q))
  const inside = sheets.filter((s) => !starts.includes(s) && fold(s.name).includes(q))
  return [...starts, ...inside].slice(0, max)
}

/** Filter of the sheets list: name contains the query, or number starts with it. */
export function matchesSheet(sheet: Pick<Sheet, 'sheet' | 'name'>, query: string): boolean {
  const q = fold(query.trim())
  return q === '' || fold(sheet.name).includes(q) || sheet.sheet.startsWith(q)
}

/** Filter of the sheets list for a run of numbers without a map: a number starts with the query. */
export function matchesSheetGap(numbers: readonly string[], query: string): boolean {
  const q = fold(query.trim())
  return q === '' || numbers.some((n) => n.startsWith(q))
}

export const NO_MAP_TEXT = 'pas de carte au 1/50 000 (en mer ou non publiée)'

/** A 4-digit number inside the range of the sheets but without a sheet: say why nothing is listed. */
export function missingSheetNote(sheets: readonly Sheet[], query: string): string | null {
  const q = query.trim()
  if (!/^\d{4}$/.test(q) || sheets.some((s) => s.sheet === q)) return null
  const highest = Math.max(...sheets.map((s) => Number(s.sheet)))
  const n = Number(q)
  return n >= 1 && n <= highest ? `Feuille ${q} : ${NO_MAP_TEXT}` : null
}

/** Validates an IGN completion response, dropping malformed entries. */
export function parsePlaces(json: unknown): Place[] {
  const results = (json as { results?: unknown } | null)?.results
  if (!Array.isArray(results)) return []
  return results.flatMap((r: unknown) => {
    const item = r as { x?: unknown; y?: unknown; fulltext?: unknown; kind?: unknown } | null
    if (
      !item ||
      typeof item.x !== 'number' ||
      typeof item.y !== 'number' ||
      typeof item.fulltext !== 'string'
    ) {
      return []
    }
    return [
      {
        label: item.fulltext,
        kind: typeof item.kind === 'string' ? item.kind : '',
        lng: item.x,
        lat: item.y,
      },
    ]
  })
}

/** IGN Geoplateforme public autocompletion (no key needed). */
export async function searchPlaces(query: string, signal: AbortSignal, max = 5): Promise<Place[]> {
  const url =
    `${IGN_COMPLETION}?terr=METROPOLE&type=PositionOfInterest` +
    `&maximumResponses=${max}&text=${encodeURIComponent(query)}`
  const res = await fetch(url, { signal })
  if (!res.ok) return []
  return parsePlaces(await res.json())
}
