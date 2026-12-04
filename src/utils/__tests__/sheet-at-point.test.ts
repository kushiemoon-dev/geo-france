import { describe, expect, it } from 'vitest'
import { findSheetAtPoint, isCovered } from '../sheet-at-point.ts'
import { SHEETS } from '../../config/notices.ts'
import type { Sheet } from '../../config/notices.ts'

const sheet = (id: string, bbox: Sheet['bbox']): Sheet => ({
  sheet: id,
  name: `Sheet ${id}`,
  brgmName: `Sheet ${id}`,
  url: `https://example.test/${id}.pdf`,
  regions: ['bretagne'],
  bbox,
})

const A = sheet('0001', [0, 0, 2, 2])
const B = sheet('0002', [1, 0, 3, 2])

describe('findSheetAtPoint', () => {
  it('returns the only sheet containing the point', () => {
    expect(findSheetAtPoint([A, B], 0.2, 1)).toBe(A)
    expect(findSheetAtPoint([A, B], 2.8, 1)).toBe(B)
  })

  it('returns null when no sheet contains the point', () => {
    expect(findSheetAtPoint([A, B], 10, 10)).toBeNull()
    expect(findSheetAtPoint([], 1, 1)).toBeNull()
  })

  it('picks the sheet whose bbox center is the closest on an overlap', () => {
    expect(findSheetAtPoint([A, B], 1.2, 1)).toBe(A)
    expect(findSheetAtPoint([B, A], 1.8, 1)).toBe(B)
  })

  it('includes the bbox edges', () => {
    expect(findSheetAtPoint([A], 2, 2)).toBe(A)
    expect(findSheetAtPoint([A], 0, 0)).toBe(A)
  })

  it('breaks an exact tie with the lowest sheet number', () => {
    expect(findSheetAtPoint([B, A], 1.5, 1)).toBe(A)
  })

  it('weights longitude by cos(lat) when comparing distances', () => {
    // At lat 60 a degree of longitude is half a degree of latitude.
    const wide = sheet('0003', [0, 59, 4, 61]) // center (2, 60)
    const tall = sheet('0004', [1, 56, 3, 64]) // center (2, 60) shifted below
    const high = sheet('0005', [1, 58, 5, 62]) // center (3, 60)
    expect(findSheetAtPoint([wide, tall, high], 2, 60)).toBe(wide)
    // Point (1.9, 60.4): lng offsets are halved by cos(60), lat offsets are not.
    const nearLng = sheet('0006', [-3, 59, 3, 61.5]) // center (0, 60.25): far in lng, near in lat
    const nearLat = sheet('0007', [0, 55, 4, 63.9]) // center (2, 59.45): near in lng, far in lat
    expect(findSheetAtPoint([nearLat, nearLng], 1.9, 60.4)).toBe(nearLng)
  })

  it('does not alter its input', () => {
    const input = [B, A]
    findSheetAtPoint(input, 1.5, 1)
    expect(input).toEqual([B, A])
  })

  it('finds a sheet around Flamanville in the real catalogue, never 0324', () => {
    const found = findSheetAtPoint(SHEETS, -1.88, 49.53)
    expect(found).not.toBeNull()
    expect(found!.sheet >= '0072' && found!.sheet <= '0093').toBe(true)
    expect(found!.sheet).not.toBe('0324')
  })
})

describe('isCovered', () => {
  it('is true inside the bbox of a sheet of an active region', () => {
    expect(isCovered([A, B], 0.5, 1, ['bretagne'])).toBe(true)
  })

  it('is false outside every bbox', () => {
    expect(isCovered([A, B], 10, 10, ['bretagne'])).toBe(false)
  })

  it('is false when the sheet belongs to a region that is not active', () => {
    expect(isCovered([A, B], 0.5, 1, ['normandie'])).toBe(false)
  })
})
