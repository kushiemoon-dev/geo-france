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
