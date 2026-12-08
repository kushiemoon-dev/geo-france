import type { Sheet } from '../config/notices.ts'

export type ViewBounds = readonly [west: number, south: number, east: number, north: number]

export function filterSheetsInView(
  sheets: readonly Sheet[],
  view: ViewBounds,
  regionId?: string
): Sheet[] {
  const [west, south, east, north] = view
  if (west > east) return []
  return sheets
    .filter((s) => regionId === undefined || s.regions.includes(regionId))
    .filter(
      (s) => s.bbox[0] <= east && s.bbox[2] >= west && s.bbox[1] <= north && s.bbox[3] >= south
    )
    .sort((a, b) => a.sheet.localeCompare(b.sheet))
}

export interface SheetGap {
  first: string
  last: string
  numbers: readonly string[]
}

const sheetNumber = (n: number): string => String(n).padStart(4, '0')

/** `listed` with a gap before each listed sheet whose missing numbers lie between two listed sheets. */
export function withSheetGaps(
  all: readonly Pick<Sheet, 'sheet'>[],
  listed: readonly Sheet[]
): (Sheet | SheetGap)[] {
  const existing = all.map((s) => Number(s.sheet)).sort((a, b) => a - b)
  const isListed = new Set(listed.map((s) => s.sheet))
  // Gap before each existing number, keyed by that upper neighbour; 0 stands
  // for the numbers before the first sheet (0001 before 0002).
  const gapBefore = new Map<string, SheetGap>()
  existing.forEach((upper, i) => {
    const lower = i === 0 ? 0 : existing[i - 1]!
    const shown = isListed.has(sheetNumber(upper)) && (i === 0 || isListed.has(sheetNumber(lower)))
    if (upper - lower <= 1 || !shown) return
    const numbers = Array.from({ length: upper - lower - 1 }, (_, k) => sheetNumber(lower + 1 + k))
    gapBefore.set(sheetNumber(upper), { first: numbers[0]!, last: numbers.at(-1)!, numbers })
  })
  return listed.flatMap((s) => {
    const gap = gapBefore.get(s.sheet)
    return gap ? [gap, s] : [s]
  })
}
