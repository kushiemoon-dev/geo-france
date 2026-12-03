// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { setupLegend } from '../legend.ts'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { RASTER_NOTICE } from '../../config/regions.ts'

type Handler = (e?: unknown) => void

function makeMap(features: unknown[]) {
  const handlers = new Map<string, Handler[]>()
  const queryRenderedFeatures = vi.fn(() => features)
  const map = {
    getLayer: vi.fn(() => ({})),
    queryRenderedFeatures,
    on: vi.fn((event: string, h: Handler) => {
      handlers.set(event, [...(handlers.get(event) ?? []), h])
    }),
  }
  const fire = (event: string, e?: unknown) => handlers.get(event)?.forEach((h) => h(e))
  return { map: map as unknown as maplibregl.Map, queryRenderedFeatures, fire }
}

const f = (notation: string, descr: string) => ({
  properties: { NOTATION: notation, DESCR: descr, C_FOND: 0, M_FOND: 0, J_FOND: 0, N_FOND: 0 },
})

describe('setupLegend', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ''
    store.setState({ mode: 'national' })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('never renders an image nor requests GetLegendGraphic', () => {
    const { map } = makeMap([])
    setupLegend(map)
    bus.emit('mode:change', { mode: 'local' })
    expect(document.querySelector('img')).toBeNull()
    expect(document.body.innerHTML).not.toContain('GetLegendGraphic')
  })

  it('lists the age units and a rock type block in the national legend', () => {
    const { map } = makeMap([])
    setupLegend(map)
    const national = document.querySelector('.legend-national')!
    expect(national.textContent).not.toContain('Roches cristallines')
    expect(national.textContent).toContain('Holocène')
    const types = national.querySelectorAll('.legend-rock-types .legend-item')
    expect(types).toHaveLength(5)
    expect(national.querySelector('.legend-rock-types')?.textContent).toContain('Type de roche')
    expect(national.querySelector('.legend-rock-types')?.textContent).toContain('croix')
  })

  it('does not query features in national mode', () => {
    const { map, queryRenderedFeatures, fire } = makeMap([f('p', 'Alluvions')])
    setupLegend(map)
    fire('moveend')
    vi.advanceTimersByTime(250)
    expect(queryRenderedFeatures).not.toHaveBeenCalled()
  })

  it('renders a deduplicated sorted list in local mode', () => {
    const { map } = makeMap([f('j3', 'Calcaires'), f('p', 'Alluvions'), f('p', 'Alluvions')])
    setupLegend(map)
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    const items = document.querySelectorAll('.legend-local .legend-item')
    expect(items).toHaveLength(2)
    expect(items[0]?.textContent).toContain('Alluvions')
    expect(items[1]?.textContent).toContain('Calcaires')
    expect(items[0]?.querySelector('.legend-swatch')).not.toBeNull()
    expect(document.querySelector('.legend-empty')?.getAttribute('style')).toContain('none')
  })

  it('shows the empty message when no formation is visible', () => {
    const { map } = makeMap([])
    setupLegend(map)
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    const empty = document.querySelector('.legend-empty') as HTMLElement
    expect(empty.style.display).toBe('')
    expect(empty.textContent).toContain('Aucune formation')
  })

  it('does not interpret BRGM text as HTML', () => {
    const { map } = makeMap([f('p', '<script>alert(1)</script>')])
    setupLegend(map)
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    expect(document.querySelector('.legend-local script')).toBeNull()
    expect(document.querySelector('.legend-local')?.textContent).toContain('<script>')
  })

  it('caps the rows and reports the hidden count', () => {
    const many = Array.from({ length: 65 }, (_, i) => f(`x${i}`, `d${i}`))
    const { map } = makeMap(many)
    setupLegend(map)
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    expect(document.querySelectorAll('.legend-local .legend-item')).toHaveLength(60)
    expect(document.querySelector('.legend-more')?.textContent).toContain('+5 autres formations')
  })

  it('refreshes after moveend, sourcedata and region:loaded with a debounce', () => {
    const { map, queryRenderedFeatures, fire } = makeMap([f('p', 'A')])
    setupLegend(map)
    store.setState({ mode: 'local' })
    fire('moveend')
    expect(queryRenderedFeatures).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    expect(queryRenderedFeatures).toHaveBeenCalledTimes(1)
    expect(document.querySelectorAll('.legend-local .legend-item')).toHaveLength(1)

    fire('sourcedata', { sourceId: 'brgm-wms', isSourceLoaded: true })
    fire('sourcedata', { sourceId: 'geology-x', isSourceLoaded: false })
    vi.advanceTimersByTime(250)
    expect(queryRenderedFeatures).toHaveBeenCalledTimes(1)

    fire('sourcedata', { sourceId: 'geology-x', isSourceLoaded: true })
    vi.advanceTimersByTime(250)
    expect(queryRenderedFeatures).toHaveBeenCalledTimes(2)

    bus.emit('region:loaded', { regionId: 'x' })
    vi.advanceTimersByTime(250)
    expect(queryRenderedFeatures).toHaveBeenCalledTimes(3)
  })

  it('restores the national legend when leaving local mode', () => {
    const { map } = makeMap([])
    setupLegend(map)
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    store.setState({ mode: 'national' })
    bus.emit('mode:change', { mode: 'national' })
    expect(document.querySelector('h3')?.textContent).toBe('Périodes géologiques')
    expect((document.querySelector('.legend-local') as HTMLElement).style.display).toBe('none')
  })
})

describe('setupLegend on a raster territory', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ''
    store.setState({ mode: 'national', regionId: 'france' })
  })
  afterEach(() => {
    vi.useRealTimers()
    store.setState({ regionId: 'france' })
  })

  const panelText = () => document.querySelector('.legend-panel')!.textContent
  const visible = (sel: string) =>
    (document.querySelector<HTMLElement>(sel)!.style.display ?? '') !== 'none'

  it('shows the exact notice instead of the legends, then restores them', () => {
    const { map } = makeMap([])
    setupLegend(map)
    store.setState({ regionId: 'martinique' })
    bus.emit('region:loaded', { regionId: 'martinique' })
    expect(document.querySelector('.legend-raster')!.textContent).toBe(RASTER_NOTICE)
    expect(visible('.legend-raster')).toBe(true)
    expect(visible('.legend-national')).toBe(false)
    expect(visible('.legend-local')).toBe(false)
    store.setState({ regionId: 'bretagne' })
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(visible('.legend-raster')).toBe(false)
    expect(visible('.legend-national')).toBe(true)
    expect(panelText()).toContain('Périodes géologiques')
  })

  it('adds the scale note for Guyane', () => {
    const { map } = makeMap([])
    setupLegend(map)
    store.setState({ regionId: 'guyane' })
    bus.emit('region:loaded', { regionId: 'guyane' })
    expect(document.querySelector('.legend-raster')!.textContent).toBe(
      `${RASTER_NOTICE}. Échelle 1/500 000`
    )
  })

  it('applies at mount when the raster region is already current', () => {
    store.setState({ regionId: 'mayotte' })
    setupLegend(makeMap([]).map)
    expect(document.querySelector('.legend-raster')!.textContent).toBe(RASTER_NOTICE)
    expect(visible('.legend-national')).toBe(false)
  })

  it('keeps the notice when the mode changes, and never queries features', () => {
    const { map, queryRenderedFeatures, fire } = makeMap([f('p', 'Alluvions')])
    setupLegend(map)
    store.setState({ regionId: 'reunion' })
    bus.emit('region:loaded', { regionId: 'reunion' })
    bus.emit('mode:change', { mode: 'local' })
    expect(visible('.legend-local')).toBe(false)
    fire('moveend')
    vi.advanceTimersByTime(250)
    expect(queryRenderedFeatures).not.toHaveBeenCalled()
  })

  it('ignores sourcedata of the overseas raster source', () => {
    const { map, queryRenderedFeatures, fire } = makeMap([f('p', 'Alluvions')])
    setupLegend(map)
    store.setState({ mode: 'local' })
    fire('sourcedata', { sourceId: 'brgm-overseas', isSourceLoaded: true })
    vi.advanceTimersByTime(250)
    expect(queryRenderedFeatures).not.toHaveBeenCalled()
  })
})
