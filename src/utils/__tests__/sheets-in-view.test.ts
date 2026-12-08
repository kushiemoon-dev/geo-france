import { describe, it, expect } from 'vitest'
import {
  filterSheetsInView,
  withSheetGaps,
  type SheetGap,
  type ViewBounds,
} from '../sheets-in-view.ts'
import { SHEETS, type Sheet } from '../../config/notices.ts'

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

describe('withSheetGaps', () => {
  const isGap = (x: Sheet | SheetGap): x is SheetGap => 'numbers' in x
  const label = (x: Sheet | SheetGap) => (isGap(x) ? `${x.first}-${x.last}` : x.sheet)

  it('lists the 68 numbers without a map in 48 gaps when every sheet is listed', () => {
    const result = withSheetGaps(SHEETS, [...SHEETS])
    const gaps = result.filter(isGap)
    expect(gaps).toHaveLength(48)
    expect(gaps.flatMap((g) => g.numbers)).toHaveLength(68)
    expect(result.filter((x) => !isGap(x))).toHaveLength(SHEETS.length)
  })

  it('places a gap between its two neighbours, and 0001 before 0002', () => {
    const labels = withSheetGaps(SHEETS, [...SHEETS]).map(label)
    expect(labels.slice(0, 2)).toEqual(['0001-0001', '0002'])
    const at = labels.indexOf('0054-0056')
    expect(labels.slice(at - 1, at + 2)).toEqual(['0053', '0054-0056', '0057'])
    const gap = withSheetGaps(SHEETS, [...SHEETS]).find((x) => isGap(x) && x.first === '0054')
    expect(gap).toEqual({ first: '0054', last: '0056', numbers: ['0054', '0055', '0056'] })
  })

  it('does not depend on the order of the listed sheets', () => {
    const listed = SHEETS.filter((s) => ['0053', '0057'].includes(s.sheet)).reverse()
    expect(withSheetGaps(SHEETS, listed).map(label)).toEqual(['0054-0056', '0057', '0053'])
  })

  it('hides a gap when one of its neighbours is not listed', () => {
    const listed = SHEETS.filter((s) => s.sheet === '0053')
    expect(withSheetGaps(SHEETS, listed).map(label)).toEqual(['0053'])
  })
})
