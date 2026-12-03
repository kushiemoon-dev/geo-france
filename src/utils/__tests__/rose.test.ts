import { describe, it, expect } from 'vitest'
import { dipBins, faultBins, median, dominantBin, petalPath } from '../rose.ts'

describe('dipBins', () => {
  it('counts azimuths in 10 degree bins and wraps negatives and 360', () => {
    const bins = dipBins([{ azimut: 5 }, { azimut: 365 }, { azimut: -5 }, { azimut: 95 }])
    expect(bins).toHaveLength(36)
    expect(bins[0]).toBe(2)
    expect(bins[35]).toBe(1)
    expect(bins[9]).toBe(1)
  })

  it('returns zeros for no dips and does not mutate its input', () => {
    expect(dipBins([]).every((n) => n === 0)).toBe(true)
    const input = Object.freeze([Object.freeze({ azimut: 10 })])
    expect(() => dipBins(input)).not.toThrow()
  })
})

describe('faultBins', () => {
  it('weights a north-south segment into bin 0 by its length', () => {
    const bins = faultBins([
      [
        [0, 0],
        [0, 1],
      ],
    ])
    expect(bins).toHaveLength(18)
    expect(bins[0]).toBeCloseTo(1)
    expect(bins.slice(1).every((n) => n === 0)).toBe(true)
  })

  it('puts an east-west segment in bin 9', () => {
    const bins = faultBins([
      [
        [0, 0],
        [1, 0],
      ],
    ])
    expect(bins[9]).toBeGreaterThan(0)
  })

  it('folds opposite directions together (modulo 180)', () => {
    const up = faultBins([
      [
        [0, 0],
        [0, 1],
      ],
    ])
    const down = faultBins([
      [
        [0, 1],
        [0, 0],
      ],
    ])
    expect(down[0]).toBeCloseTo(up[0]!)
  })

  it('ignores lines with fewer than two points', () => {
    expect(faultBins([[[0, 0]]]).every((n) => n === 0)).toBe(true)
  })
})

describe('median', () => {
  it('takes the upper middle value of the sorted list', () => {
    expect(median([30, 10, 20])).toBe(20)
    expect(median([10, 20, 30, 40])).toBe(30)
  })

  it('excludes non-finite values and the 999 sentinel', () => {
    expect(median([999, 40, NaN, 60, 999])).toBe(60)
  })

  it('returns null when nothing is usable', () => {
    expect(median([])).toBeNull()
    expect(median([999])).toBeNull()
  })
})

describe('dominantBin', () => {
  it('returns the index of the largest bin', () => {
    expect(dominantBin([0, 3, 9, 1])).toBe(2)
  })

  it('returns -1 when every bin is empty', () => {
    expect(dominantBin([0, 0, 0])).toBe(-1)
  })
})

describe('petalPath', () => {
  it('draws a 10 degree wedge from the centre', () => {
    const d = petalPath(0, 80)
    expect(d.startsWith('M0,0 L')).toBe(true)
    expect(d.endsWith('Z')).toBe(true)
    expect(d).toContain('A80.0,80.0 0 0 1')
  })

  it('collapses to the centre for a zero radius', () => {
    expect(petalPath(3, 0)).toContain('A0.0,0.0')
  })
})
