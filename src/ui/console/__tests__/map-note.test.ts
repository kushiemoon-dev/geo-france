// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { store } from '../../../core/state.ts'
import { bus } from '../../../core/events.ts'
import { setupMapNote } from '../map-note.ts'

type Handler = () => void

function makeMap(zoom: number) {
  const handlers = new Map<string, Handler>()
  const state = { zoom }
  return {
    map: {
      on: vi.fn((e: string, h: Handler) => void handlers.set(e, h)),
      getZoom: () => state.zoom,
    } as unknown as maplibregl.Map,
    zoomTo: (z: number) => {
      state.zoom = z
      handlers.get('zoomend')?.()
    },
  }
}

let note: HTMLElement

function setup(zoom = 12) {
  note = document.createElement('p')
  note.hidden = true
  const m = makeMap(zoom)
  setupMapNote(m.map, { note })
  return m
}

describe('map note', () => {
  beforeEach(() => store.setState({ mode: 'national', regionId: 'bretagne' }))

  it('is hidden on the interactive map', () => {
    setup()
    expect(note.hidden).toBe(true)
    expect(note.textContent).toBe('')
  })

  it('explains raster territories', () => {
    store.setState({ regionId: 'martinique' })
    setup()
    expect(note.hidden).toBe(false)
    expect(note.textContent).toContain('formations non interrogeables')
  })

  it('asks to zoom in on the printed map until zoom 10', () => {
    store.setState({ mode: 'local' })
    const { zoomTo } = setup(8)
    expect(note.hidden).toBe(false)
    expect(note.textContent).toBe('Zoomez pour afficher les feuilles imprimées.')
    zoomTo(10)
    expect(note.hidden).toBe(true)
  })

  it('follows mode and region changes', () => {
    setup(8)
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    expect(note.hidden).toBe(false)
    store.setState({ mode: 'national', regionId: 'reunion' })
    bus.emit('region:loaded', { regionId: 'reunion' })
    expect(note.textContent).toContain('formations non interrogeables')
  })
})
