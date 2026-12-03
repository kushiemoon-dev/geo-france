import { describe, it, expect } from 'vitest'
import { mapScale, formatCoords } from '../map-scale.ts'

const plain = (s: string): string => s.replace(/\s/g, ' ')

describe('mapScale', () => {
  it('computes a round bar length and a 2-digit ratio', () => {
    const s = mapScale(48.27, 11.5, 120)
    expect(plain(s.ratio)).toMatch(/^1 : \d{1,3}( \d{3})*$/)
    expect(s.px).toBeGreaterThan(0)
    expect(s.px).toBeLessThanOrEqual(120)
    expect(s.label).toMatch(/^(1|2|5)0* (m|km)$/)
  })

  it('gives 1 : 48 000 at zoom 12 at the latitude of Carhaix', () => {
    expect(plain(mapScale(48.27, 12, 120).ratio)).toBe('1 : 48 000')
  })

  it('switches to km above 1000 m', () => {
    expect(mapScale(46, 6, 120).label).toMatch(/km$/)
  })
})

describe('formatCoords', () => {
  it('formats north/west coordinates', () => {
    expect(formatCoords(-3.5616, 48.2686)).toBe('48,2686° N  3,5616° O')
  })

  it('formats south/east coordinates', () => {
    expect(formatCoords(55.5, -21.1)).toBe('21,1000° S  55,5000° E')
  })
})
