import { describe, it, expect, vi } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { applyBasemapTheme } from '../basemap-theme.ts'

function makeMap(existing: string[]) {
  return {
    getLayer: vi.fn((id: string) => (existing.includes(id) ? {} : undefined)),
    setPaintProperty: vi.fn(),
  }
}
const asMap = (m: ReturnType<typeof makeMap>) => m as unknown as maplibregl.Map
const painted = (m: ReturnType<typeof makeMap>, layer: string, prop: string) =>
  m.setPaintProperty.mock.calls.find((c) => c[0] === layer && c[1] === prop)?.[2]

describe('applyBasemapTheme', () => {
  const all = ['osm-base', 'sheets-line', 'sheet-focus', 'sheets-label']

  it('darkens and desaturates the basemap in the dark theme', () => {
    const map = makeMap(all)
    applyBasemapTheme(asMap(map), true)
    expect(painted(map, 'osm-base', 'raster-saturation')).toBe(-1)
    expect(painted(map, 'osm-base', 'raster-brightness-max')).toBe(0.32)
    expect(painted(map, 'osm-base', 'raster-brightness-min')).toBe(0.02)
    expect(painted(map, 'osm-base', 'raster-contrast')).toBe(0.25)
    expect(painted(map, 'sheets-line', 'line-color')).toBe('#e9edef')
    expect(painted(map, 'sheets-label', 'text-halo-color')).toBe('#10171d')
  })

  it('uses a light, slightly desaturated basemap in the light theme', () => {
    const map = makeMap(all)
    applyBasemapTheme(asMap(map), false)
    expect(painted(map, 'osm-base', 'raster-saturation')).toBe(-0.85)
    expect(painted(map, 'osm-base', 'raster-brightness-max')).toBe(1)
    expect(painted(map, 'osm-base', 'raster-brightness-min')).toBe(0.25)
    expect(painted(map, 'osm-base', 'raster-contrast')).toBe(-0.15)
    expect(painted(map, 'sheet-focus', 'line-color')).toBe('#17212B')
  })

  it('skips layers that are not in the style yet', () => {
    const map = makeMap(['osm-base'])
    expect(() => applyBasemapTheme(asMap(map), true)).not.toThrow()
    expect(map.setPaintProperty.mock.calls.every((c) => c[0] === 'osm-base')).toBe(true)
  })
})
