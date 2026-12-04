import type { Sheet } from '../config/notices.ts'

function contains(bbox: Sheet['bbox'], lng: number, lat: number): boolean {
  const [minLng, minLat, maxLng, maxLat] = bbox
  return lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat
}

function distanceToCenter(bbox: Sheet['bbox'], lng: number, lat: number): number {
  const [minLng, minLat, maxLng, maxLat] = bbox
  const dLng = (lng - (minLng + maxLng) / 2) * Math.cos((lat * Math.PI) / 180)
  const dLat = lat - (minLat + maxLat) / 2
  return Math.hypot(dLng, dLat)
}

/**
 * Sheet whose bbox contains the point; on an overlap, the one whose bbox center
 * is the closest, then the lowest sheet number.
 *
 * Known limit: the bbox is a rectangle, not the real outline of the sheet.
 */
export function findSheetAtPoint(sheets: readonly Sheet[], lng: number, lat: number): Sheet | null {
  let best: Sheet | null = null
  let bestDistance = Infinity
  for (const s of sheets) {
    if (!contains(s.bbox, lng, lat)) continue
    const d = distanceToCenter(s.bbox, lng, lat)
    if (d < bestDistance || (d === bestDistance && best !== null && s.sheet < best.sheet)) {
      best = s
      bestDistance = d
    }
  }
  return best
}

/**
 * True when a sheet of one of the active regions contains the point.
 *
 * ponytail: bbox rectangles, a bit of sea or of a neighbouring country counts
 * as covered. Use the real outlines if that ever matters.
 */
export function isCovered(
  sheets: readonly Sheet[],
  lng: number,
  lat: number,
  regionIds: readonly string[]
): boolean {
  return sheets.some(
    (s) => contains(s.bbox, lng, lat) && s.regions.some((r) => regionIds.includes(r))
  )
}
