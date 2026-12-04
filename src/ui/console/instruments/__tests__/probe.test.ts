// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const peekAt = vi.fn()
vi.mock('../../../../map/view-sampler.ts', () => ({ peekAt: (...a: unknown[]) => peekAt(...a) }))

import { store } from '../../../../core/state.ts'
import { AGE_UNITS } from '../../../../utils/age-units.ts'
import type { TileParts } from '../../shell.ts'
import { setupProbe } from '../probe.ts'

type Handler = (e?: unknown) => void

function makeMap() {
  const handlers = new Map<string, Handler>()
  return {
    map: {
      on: vi.fn((event: string, h: Handler) => void handlers.set(event, h)),
      getCenter: () => ({ lng: -3.5, lat: 48.2 }),
      project: () => ({ x: 400, y: 300 }),
      getContainer: () => document.getElementById('map')!,
    } as unknown as maplibregl.Map,
    fire: (event: string, arg?: unknown) => handlers.get(event)?.(arg),
  }
}

const carb = AGE_UNITS.find((u) => u.key === 'carbonifere')!
let tile: TileParts

function setup(coarse = false) {
  document.body.innerHTML = '<div id="map"></div>'
  vi.stubGlobal('matchMedia', () => ({ matches: coarse }))
  vi.stubGlobal('requestAnimationFrame', (cb: () => void) => {
    cb()
    return 1
  })
  const root = document.createElement('div')
  tile = { root, title: document.createElement('h2'), body: document.createElement('div') }
  root.append(tile.title, tile.body)
  const m = makeMap()
  setupProbe(m.map, tile)
  return m
}
const text = (selector: string): string => tile.body.querySelector(selector)!.textContent!

describe('probe instrument (pointer)', () => {
  beforeEach(() => {
    peekAt.mockReset()
    store.setState({ mode: 'national', regionId: 'france' })
  })

  it('invites to hover before any move', () => {
    setup()
    expect(tile.title.textContent).toBe('Sous le curseur Survolez la carte')
    expect(text('.sonde-nom')).toBe('Rien sous le curseur')
  })

  it('shows the formation under the cursor, coloured by its age unit', () => {
    const { fire } = setup()
    peekAt.mockReturnValue({ unit: carb, notation: 'h2bS', name: 'Formation de Pont-Buis' })
    fire('mousemove', { point: { x: 10, y: 20 }, lngLat: { lng: -3.5616, lat: 48.2686 } })
    expect(peekAt).toHaveBeenCalledWith(expect.anything(), [10, 20])
    expect(text('.sonde-code')).toBe('h2bS')
    expect(text('.sonde-nom')).toBe('Formation de Pont-Buis')
    expect(text('.sonde-meta')).toContain('Carbonifère')
    expect(text('.sonde-meta')).toMatch(/Ma$/)
    const sonde = tile.body.querySelector<HTMLElement>('.sonde')!
    expect(sonde.style.getPropertyValue('--c')).toBe(carb.color)
    expect(tile.title.textContent).toContain('48,2686° N')
  })

  it('falls back to the unit label, then the code, when there is no readable name', () => {
    const { fire } = setup()
    const e = { point: { x: 1, y: 1 }, lngLat: { lng: 0, lat: 0 } }
    peekAt.mockReturnValue({ unit: carb, notation: 'x', name: '' })
    fire('mousemove', e)
    expect(text('.sonde-nom')).toBe(carb.label)
    peekAt.mockReturnValue({ unit: null, notation: 'x', name: '' })
    fire('mousemove', e)
    expect(text('.sonde-nom')).toBe('x')
    expect(text('.sonde-meta')).toBe('Âge non renseigné')
  })

  it('says nothing is under the cursor over an empty spot', () => {
    const { fire } = setup()
    peekAt.mockReturnValue(null)
    fire('mousemove', { point: { x: 1, y: 1 }, lngLat: { lng: -3.5616, lat: 48.2686 } })
    expect(text('.sonde-nom')).toBe('Rien sous le curseur')
    expect(text('.sonde-meta')).toBe('Survolez une formation, cliquez pour sa fiche.')
    expect(tile.body.querySelector('.sonde')!.classList.contains('active')).toBe(false)
  })
})

describe('probe instrument (touch)', () => {
  beforeEach(() => peekAt.mockReset())

  it('reads the centre of the map on every move and shows a reticle', () => {
    const { fire } = setup(true)
    peekAt.mockReturnValue({ unit: carb, notation: 'h2bS', name: 'Formation de Pont-Buis' })
    fire('move')
    expect(peekAt).toHaveBeenCalledWith(expect.anything(), [400, 300])
    expect(text('.sonde-nom')).toBe('Formation de Pont-Buis')
    expect(document.querySelector('#map .mire')).not.toBeNull()
  })

  it('ignores the pointer events', () => {
    const { fire } = setup(true)
    fire('mousemove', { point: { x: 1, y: 1 }, lngLat: { lng: 0, lat: 0 } })
    expect(peekAt).not.toHaveBeenCalled()
  })
})

describe('probe instrument, outside the covered area and compact line', () => {
  beforeEach(() => {
    peekAt.mockReset()
    store.setState({ mode: 'national', regionId: 'france' })
  })
  const covered = { point: { x: 1, y: 1 }, lngLat: { lng: -3.5616, lat: 48.2686 } }
  const away = { point: { x: 1, y: 1 }, lngLat: { lng: -20, lat: 40 } }

  it('says "Hors de la zone couverte" away from every sheet', () => {
    const { fire } = setup()
    peekAt.mockReturnValue(null)
    fire('mousemove', away)
    expect(text('.sonde-nom')).toBe('Hors de la zone couverte')
    expect(text('.sonde-meta')).toBe('')
  })

  it('keeps "Rien sous le curseur" inside the covered area', () => {
    const { fire } = setup()
    peekAt.mockReturnValue(null)
    fire('mousemove', covered)
    expect(text('.sonde-nom')).toBe('Rien sous le curseur')
  })

  it('keeps "Rien sous le curseur" on a raster territory', () => {
    store.setState({ regionId: 'reunion' })
    const { fire } = setup()
    peekAt.mockReturnValue(null)
    fire('mousemove', away)
    expect(text('.sonde-nom')).toBe('Rien sous le curseur')
  })

  it('shows the same code and name in a compact line on the map', () => {
    const { fire } = setup()
    peekAt.mockReturnValue({ unit: carb, notation: 'h2bS', name: 'Formation de Pont-Buis' })
    fire('mousemove', covered)
    const mini = document.querySelector<HTMLElement>('#map .sonde-mini')!
    expect(mini.getAttribute('aria-hidden')).toBe('true')
    expect(mini.textContent).toContain('48,2686° N')
    expect(mini.querySelector('.sonde-mini-code')!.textContent).toBe('h2bS')
    expect(mini.querySelector('.sonde-mini-nom')!.textContent).toBe('Formation de Pont-Buis')
    expect(mini.style.getPropertyValue('--c')).toBe(carb.color)
  })

  it('also fills the compact line from the reticle on a touch screen', () => {
    const { fire } = setup(true)
    peekAt.mockReturnValue({ unit: carb, notation: 'h2bS', name: 'Formation de Pont-Buis' })
    fire('move')
    expect(document.querySelector('#map .sonde-mini-nom')!.textContent).toBe(
      'Formation de Pont-Buis'
    )
  })
})
