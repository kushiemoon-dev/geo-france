import { describe, it, expect } from 'vitest'
import { filterSheetsInView, type ViewBounds } from '../sheets-in-view.ts'
import type { Sheet } from '../../config/notices.ts'

function sheet(id: string, bbox: Sheet['bbox'], regions: string[] = ['a']): Sheet {
  return { sheet: id, name: `n${id}`, brgmName: `b${id}`, url: `u${id}`, regions, bbox }
}

const view: ViewBounds = [0, 0, 10, 10]

describe('filterSheetsInView', () => {
  it('keeps a partially intersecting sheet', () => {
    expect(filterSheetsInView([sheet('0001', [5, 5, 15, 15])], view)).toHaveLength(1)
  })

  it('keeps a sheet fully contained in the view', () => {
    expect(filterSheetsInView([sheet('0001', [2, 2, 3, 3])], view)).toHaveLength(1)
  })

  it('keeps a sheet that fully contains the view', () => {
    expect(filterSheetsInView([sheet('0001', [-5, -5, 20, 20])], view)).toHaveLength(1)
  })

  it('includes a sheet that only touches the view edge', () => {
    expect(filterSheetsInView([sheet('0001', [10, 0, 12, 10])], view)).toHaveLength(1)
  })

  it('drops sheets outside the view', () => {
    const out = [sheet('0001', [11, 0, 12, 10]), sheet('0002', [0, 11, 10, 12])]
    expect(filterSheetsInView(out, view)).toEqual([])
  })

  it('treats a zero-area view as a point', () => {
    const sheets = [sheet('0001', [0, 0, 10, 10]), sheet('0002', [6, 6, 8, 8])]
    expect(filterSheetsInView(sheets, [5, 5, 5, 5]).map((s) => s.sheet)).toEqual(['0001'])
  })

  it('returns an empty list for an inverted view without throwing', () => {
    expect(filterSheetsInView([sheet('0001', [-20, -20, 20, 20])], [10, 0, -10, 10])).toEqual([])
  })

  it('sorts by sheet number', () => {
    const sheets = [sheet('0300', [1, 1, 2, 2]), sheet('0010', [1, 1, 2, 2])]
    expect(filterSheetsInView(sheets, view).map((s) => s.sheet)).toEqual(['0010', '0300'])
  })

  it('does not mutate its input', () => {
    const sheets = [sheet('0300', [1, 1, 2, 2]), sheet('0010', [1, 1, 2, 2])]
    const copy = [...sheets]
    const result = filterSheetsInView(sheets, view)
    expect(sheets).toEqual(copy)
    expect(result).not.toBe(sheets)
  })

  it('lists a sheet spanning two regions once', () => {
    const result = filterSheetsInView([sheet('0001', [1, 1, 2, 2], ['a', 'b'])], view)
    expect(result).toHaveLength(1)
  })
})

describe('filterSheetsInView by region', () => {
  const mixed = [
    sheet('0001', [1, 1, 2, 2], ['a']),
    sheet('0002', [3, 3, 4, 4], ['b']),
    sheet('0003', [5, 5, 6, 6], ['a', 'b']),
  ]

  it('keeps only the sheets of the given region', () => {
    expect(filterSheetsInView(mixed, view, 'a').map((s) => s.sheet)).toEqual(['0001', '0003'])
  })

  it('keeps every sheet in view when no region is given', () => {
    expect(filterSheetsInView(mixed, view)).toHaveLength(3)
  })
})
