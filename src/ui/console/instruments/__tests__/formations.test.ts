// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const isolate = vi.fn()
vi.mock('../../../../map/highlight.ts', () => ({ isolate: (...a: unknown[]) => isolate(...a) }))
const legendFeatures = vi.fn()
vi.mock('../../../../map/view-sampler.ts', () => ({
  legendFeatures: (...a: unknown[]) => legendFeatures(...a),
}))

import { store } from '../../../../core/state.ts'
import { bus } from '../../../../core/events.ts'
import { AGE_UNITS } from '../../../../utils/age-units.ts'
import type { ViewContent, ViewFormation } from '../../../../utils/view-content.ts'
import type { TileParts } from '../../shell.ts'
import { setupFormations, FORMATIONS_MIN_ZOOM } from '../formations.ts'

const carb = AGE_UNITS.find((u) => u.key === 'carbonifere')!
const formation = (raw: string, descr: string, share: number): ViewFormation => ({
  notation: raw,
  raw,
  descr,
  unitKey: 'carbonifere',
  share,
})
const view = (formations: ViewFormation[]): ViewContent => ({
  units: [{ unit: carb, share: 1 }],
  undated: 0,
  rocks: [],
  undatedRocks: [],
  formations,
  covered: 1,
})

let zoom = 9
const map = { getZoom: () => zoom } as unknown as maplibregl.Map
let tile: TileParts
const buttons = (): HTMLElement[] => [...tile.body.querySelectorAll<HTMLElement>('.formation')]

describe('formations instrument (interactive map)', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    zoom = 9
    isolate.mockClear()
    store.setState({ mode: 'national', regionId: 'bretagne', isolated: null })
    const root = document.createElement('div')
    tile = { root, title: document.createElement('h2'), body: document.createElement('div') }
    root.append(tile.title, tile.body)
    setupFormations(map, tile)
  })

  it('asks to zoom in under FORMATIONS_MIN_ZOOM instead of listing unreliable formations', () => {
    zoom = FORMATIONS_MIN_ZOOM - 1
    bus.emit('view:change', view([formation('h2bS', 'Schistes', 0.7)]))
    expect(tile.title.textContent).toBe('Formations dominantes')
    expect(tile.body.textContent).toContain('Zoomez pour voir les formations dominantes')
    expect(buttons()).toHaveLength(0)
    zoom = FORMATIONS_MIN_ZOOM
    bus.emit('view:change', view([formation('h2bS', 'Schistes', 0.7)]))
    expect(buttons()).toHaveLength(1)
  })

  it('says the shares are a percentage of the surface', () => {
    bus.emit('view:change', view([formation('h2bS', 'Schistes', 0.7)]))
    expect(tile.body.querySelector('.instrument-unite')!.textContent).toBe('en % de la surface')
  })

  it('titles the tile with the number of formations in view', () => {
    bus.emit('view:change', view([formation('h2bS', 'Schistes (Formation de Pont-Buis)', 0.7)]))
    expect(tile.title.textContent).toBe('Formations dominantes, 1 dans la vue')
  })

  it('lists the five main formations with code, readable name and share', () => {
    const many = Array.from({ length: 7 }, (_, i) =>
      formation(`f${i}`, `Roche ${i} (Formation de Lieu ${i})`, 0.1)
    )
    bus.emit('view:change', view(many))
    expect(buttons()).toHaveLength(5)
    const first = buttons()[0]!
    expect(first.querySelector('b')!.textContent).toBe('f0')
    expect(first.querySelector('span')!.textContent).toBe('Formation de Lieu 0')
    expect(first.querySelector('i')!.textContent).toBe('10 %')
    expect(first.style.getPropertyValue('--c')).toBe(carb.color)
  })

  it('names a formation without description', () => {
    bus.emit('view:change', view([formation('x', '', 0.5)]))
    expect(buttons()[0]!.querySelector('span')!.textContent).toBe('Sans description')
  })

  it('previews and keeps an isolation by notation', () => {
    bus.emit('view:change', view([formation('h2bS', 'Schistes', 0.7)]))
    buttons()[0]!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    expect(isolate).toHaveBeenLastCalledWith(map, { prop: 'NOTATION', value: 'h2bS' })
    buttons()[0]!.click()
    expect(store.getState().isolated).toEqual({ prop: 'NOTATION', value: 'h2bS' })
    expect(buttons()[0]!.getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps keyboard focus on a formation after clicking it and after the next measure', () => {
    document.body.append(tile.root)
    bus.emit(
      'view:change',
      view([formation('h2bS', 'Schistes', 0.7), formation('Cz', 'Colluvions', 0.3)])
    )
    const button = buttons()[1]!
    button.focus()
    button.click()
    expect(document.activeElement).toBe(button)
    bus.emit(
      'view:change',
      view([formation('h2bS', 'Schistes', 0.7), formation('Cz', 'Colluvions', 0.3)])
    )
    expect(document.activeElement).toBe(buttons()[1])
    expect(buttons()[1]!.dataset.notation).toBe('Cz')
    tile.root.remove()
  })

  it('says so when nothing is in view', () => {
    bus.emit('view:change', view([]))
    expect(tile.body.textContent).toBe('Aucune formation dans la vue.')
  })

  it('explains the missing measure on a raster territory', () => {
    store.setState({ regionId: 'reunion' })
    bus.emit('view:change', view([]))
    expect(tile.body.textContent).toContain('pas de mesure possible')
  })
})

describe('formations instrument (printed map)', () => {
  const feature = (notation: string, descr: string, cmyk: number[]) => ({
    properties: {
      NOTATION: notation,
      DESCR: descr,
      C_FOND: cmyk[0],
      M_FOND: cmyk[1],
      J_FOND: cmyk[2],
      N_FOND: cmyk[3],
    },
  })

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    legendFeatures.mockReset()
    store.setState({ mode: 'local', regionId: 'bretagne', isolated: null })
    const root = document.createElement('div')
    tile = { root, title: document.createElement('h2'), body: document.createElement('div') }
    root.append(tile.title, tile.body)
    setupFormations(map, tile)
  })

  it('becomes the printed legend of the formations in view', () => {
    legendFeatures.mockReturnValue([
      feature('h2bS', 'Schistes', [0, 0, 100, 0]),
      feature('Fz', 'Alluvions', [50, 0, 0, 0]),
    ])
    bus.emit('view:change', view([]))
    expect(tile.title.textContent).toBe('Légende de la feuille')
    const items = [...tile.body.querySelectorAll('.legend-item')]
    expect(items).toHaveLength(2)
    expect(items[0]!.querySelector('.legend-swatch')!.getAttribute('style')).toMatch(/background/)
    expect(items.map((i) => i.querySelector('.legend-label')!.textContent)).toContain('Schistes')
  })

  it('says so when no formation is in view', () => {
    legendFeatures.mockReturnValue([])
    bus.emit('view:change', view([]))
    expect(tile.body.textContent).toBe('Aucune formation dans la vue.')
  })

  it('caps a long legend and tells how many more there are', () => {
    legendFeatures.mockReturnValue(
      Array.from({ length: 75 }, (_, i) => feature(`f${i}`, `Roche ${i}`, [0, 0, 0, 0]))
    )
    bus.emit('view:change', view([]))
    expect(tile.body.querySelectorAll('.legend-item')).toHaveLength(60)
    expect(tile.body.querySelector('.legend-more')!.textContent).toBe(
      '+15 autres formations, zoomer pour détailler'
    )
  })

  it('comes back to the dominant formations in interactive mode', () => {
    legendFeatures.mockReturnValue([feature('h2bS', 'Schistes', [0, 0, 100, 0])])
    bus.emit('view:change', view([]))
    store.setState({ mode: 'national' })
    bus.emit('view:change', view([formation('h2bS', 'Schistes', 1)]))
    expect(tile.title.textContent).toBe('Formations dominantes, 1 dans la vue')
  })
})
