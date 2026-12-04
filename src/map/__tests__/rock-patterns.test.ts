import { describe, it, expect, vi } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import {
  ROCK_TYPES,
  ensureRockPatterns,
  makePatternImage,
  rockPatternExpression,
} from '../rock-patterns.ts'

const inked = (data: Uint8Array): number[] => {
  const out: number[] = []
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] !== 0) out.push(i / 4)
  return out
}

describe('makePatternImage', () => {
  it('returns a 16x16 RGBA image for each type', () => {
    for (const type of ROCK_TYPES) {
      const img = makePatternImage(type)
      expect(img.width).toBe(16)
      expect(img.height).toBe(16)
      expect(img.data).toBeInstanceOf(Uint8Array)
      expect(img.data).toHaveLength(16 * 16 * 4)
    }
  })

  it('draws dark grey ink (#333, alpha 180) on a transparent background', () => {
    for (const type of ROCK_TYPES) {
      const { data } = makePatternImage(type)
      const pixels = inked(data)
      expect(pixels.length, type).toBeGreaterThan(0)
      expect(pixels.length, type).toBeLessThan(16 * 16)
      for (const p of pixels) {
        expect([...data.slice(p * 4, p * 4 + 4)], type).toEqual([51, 51, 51, 180])
      }
    }
  })

  it('gives each type a distinct drawing', () => {
    const drawings = ROCK_TYPES.map((t) => inked(makePatternImage(t).data).join(','))
    expect(new Set(drawings).size).toBe(ROCK_TYPES.length)
  })

  it('is deterministic and returns a new image each time', () => {
    const a = makePatternImage('plutonique')
    const b = makePatternImage('plutonique')
    expect(a).not.toBe(b)
    expect([...a.data]).toEqual([...b.data])
  })
})

describe('impact pattern', () => {
  const pixels = inked(makePatternImage('impact').data)

  it('is a small star: between 10 and 60 inked pixels', () => {
    expect(pixels.length).toBeGreaterThanOrEqual(10)
    expect(pixels.length).toBeLessThanOrEqual(60)
  })

  it('is symmetric left to right', () => {
    const set = new Set(pixels)
    for (const p of pixels) expect(set.has(Math.floor(p / 16) * 16 + (15 - (p % 16)))).toBe(true)
  })
})

describe('ensureRockPatterns', () => {
  it('registers one image per type, once', () => {
    const images = new Set<string>()
    const map = {
      hasImage: vi.fn((n: string) => images.has(n)),
      addImage: vi.fn((n: string) => images.add(n)),
    }
    ensureRockPatterns(map as unknown as maplibregl.Map)
    ensureRockPatterns(map as unknown as maplibregl.Map)
    expect(map.addImage).toHaveBeenCalledTimes(ROCK_TYPES.length)
    expect(images.has('rock-plutonique')).toBe(true)
  })
})

describe('rockPatternExpression and outline colours', () => {
  it('maps every type to its image name, with an empty fallback', () => {
    const expr = rockPatternExpression() as unknown[]
    expect(expr.slice(0, 2)).toEqual(['match', ['get', 'ROCK_TYPE']])
    for (const type of ROCK_TYPES) expect(expr).toContain(`rock-${type}`)
    expect(expr[expr.length - 1]).toBe('')
  })
})
