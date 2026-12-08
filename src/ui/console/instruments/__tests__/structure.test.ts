// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const dipsInView = vi.fn()
const faultLinesInView = vi.fn()
vi.mock('../../../../map/view-sampler.ts', () => ({
  dipsInView: (...a: unknown[]) => dipsInView(...a),
  faultLinesInView: (...a: unknown[]) => faultLinesInView(...a),
}))

import { bus } from '../../../../core/events.ts'
import type { ViewContent } from '../../../../utils/view-content.ts'
import type { TileParts } from '../../shell.ts'
import { setupDips, setupFaults } from '../structure.ts'

const empty: ViewContent = {
  units: [],
  undated: 0,
  rocks: [],
  undatedRocks: [],
  formations: [],
  covered: 0,
}
let zoom = 9
const map = { getZoom: () => zoom } as unknown as maplibregl.Map

function makeTile(): TileParts {
  const root = document.createElement('div')
  const title = document.createElement('h2')
  const body = document.createElement('div')
  root.append(title, body)
  return { root, title, body }
}
const figure = (tile: TileParts, label: string): string =>
  [...tile.body.querySelectorAll('dt')].find((d) => d.textContent === label)!.nextElementSibling!
    .textContent!
const radii = (tile: TileParts): string[] =>
  [...tile.body.querySelectorAll('.petale')].map(
    (p) => p.getAttribute('d')!.match(/A([\d.]+),/)![1]!
  )

describe('dips instrument', () => {
  let tile: TileParts

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    zoom = 9
    tile = makeTile()
    setupDips(map, tile)
  })

  it('shows count, median dip and dominant direction of the measures in view', () => {
    dipsInView.mockReturnValue([
      { azimut: 92, pendage: 30 },
      { azimut: 95, pendage: 60 },
      { azimut: 99, pendage: 999 },
      { azimut: 270, pendage: 45 },
    ])
    bus.emit('view:change', empty)
    expect(figure(tile, 'Mesures')).toBe('4')
    expect(figure(tile, 'Pendage médian')).toBe('45°')
    expect(figure(tile, 'Sens dominant')).toBe('95°')
    expect(radii(tile)[9]).toBe('80.0')
    expect(radii(tile)[27]).not.toBe('0.0')
  })

  it('shows "n. d." and a flat rose without measures', () => {
    dipsInView.mockReturnValue([])
    bus.emit('view:change', empty)
    expect(figure(tile, 'Mesures')).toBe('0')
    expect(figure(tile, 'Pendage médian')).toBe('n. d.')
    expect(figure(tile, 'Sens dominant')).toBe('n. d.')
    expect(new Set(radii(tile))).toEqual(new Set(['0.0']))
  })

  it('asks to zoom in under zoom 8, without figures', () => {
    zoom = 6
    dipsInView.mockReturnValue([])
    bus.emit('view:change', empty)
    expect(tile.body.textContent).toContain('Zoomez pour afficher les pendages')
    const shown = [...tile.body.children].filter((c) => !(c as HTMLElement).hidden)
    expect(shown.map((c) => c.textContent).join('')).not.toContain('n. d.')
    expect(tile.root.querySelector('.cadran')!.hasAttribute('hidden')).toBe(true)
  })

  it('shows the figures again from zoom 8', () => {
    zoom = 6
    bus.emit('view:change', empty)
    zoom = 9
    dipsInView.mockReturnValue([{ azimut: 92, pendage: 30 }])
    bus.emit('view:change', empty)
    expect(figure(tile, 'Mesures')).toBe('1')
    expect(tile.root.querySelector('.cadran')!.hasAttribute('hidden')).toBe(false)
    expect(tile.root.querySelector<HTMLElement>('.zoomez-note')!.hidden).toBe(true)
  })

  it('has a labelled rose', () => {
    expect(tile.body.querySelector('svg')!.getAttribute('aria-label')).toBe(
      'Rosace des sens de pendage'
    )
  })
})

describe('faults instrument', () => {
  let tile: TileParts

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    zoom = 9
    tile = makeTile()
    setupFaults(map, tile)
  })

  it('asks to zoom in under zoom 8, without a direction', () => {
    zoom = 6
    faultLinesInView.mockReturnValue([
      [
        [0, 0],
        [0, 1],
      ],
    ])
    bus.emit('view:change', empty)
    expect(tile.body.textContent).toContain('Zoomez pour une direction fiable des failles')
    expect(tile.root.querySelector('.cadran')!.hasAttribute('hidden')).toBe(true)
    expect(tile.root.querySelector('.chiffres')!.hasAttribute('hidden')).toBe(true)
  })

  it('shows the direction from zoom 8', () => {
    zoom = 6
    bus.emit('view:change', empty)
    zoom = 9
    faultLinesInView.mockReturnValue([
      [
        [0, 0],
        [0, 1],
      ],
    ])
    bus.emit('view:change', empty)
    expect(figure(tile, 'Direction dominante')).toBe('N 5°')
    expect(tile.root.querySelector('.cadran')!.hasAttribute('hidden')).toBe(false)
  })

  it('counts segments, gives the dominant direction and mirrors the rose over 360 degrees', () => {
    faultLinesInView.mockReturnValue([
      [
        [0, 0],
        [0, 1],
      ],
      [
        [0, 0],
        [0, 2],
      ],
    ])
    bus.emit('view:change', empty)
    expect(figure(tile, 'Tronçons')).toBe('2')
    expect(figure(tile, 'Direction dominante')).toBe('N 5°')
    const r = radii(tile)
    expect(r).toHaveLength(36)
    expect(r[0]).toBe('80.0')
    expect(r[18]).toBe('80.0')
  })

  it('shows "n. d." when no fault is in view', () => {
    faultLinesInView.mockReturnValue([])
    bus.emit('view:change', empty)
    expect(figure(tile, 'Tronçons')).toBe('0')
    expect(figure(tile, 'Direction dominante')).toBe('n. d.')
  })
})
