// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const loadRegion = vi.fn(() => Promise.resolve())
vi.mock('../region-manager.ts', () => ({
  loadRegion: (...a: unknown[]) => loadRegion(...(a as [])),
}))

const markers: { remove: ReturnType<typeof vi.fn>; lngLat?: number[] }[] = []
vi.mock('maplibre-gl', () => ({
  Marker: class {
    remove = vi.fn()
    lngLat?: number[]
    constructor() {
      markers.push(this)
    }
    setLngLat(p: number[]) {
      this.lngLat = p
      return this
    }
    addTo() {
      return this
    }
  },
}))

import { store } from '../../core/state.ts'
import { SHEETS } from '../../config/notices.ts'
import { goToSheet, goToPlace } from '../navigate.ts'

const carhaix = SHEETS.find((s) => s.sheet === '0277')!

function makeMap() {
  return { fitBounds: vi.fn(), flyTo: vi.fn() }
}
const asMap = (m: ReturnType<typeof makeMap>) => m as unknown as maplibregl.Map

describe('goToSheet', () => {
  beforeEach(() => {
    loadRegion.mockClear()
    markers.length = 0
  })

  it('fits the sheet bounds with a 24 px padding', async () => {
    store.setState({ regionId: 'bretagne' })
    const map = makeMap()
    await goToSheet(asMap(map), carhaix)
    expect(map.fitBounds).toHaveBeenCalledWith(
      [
        [carhaix.bbox[0], carhaix.bbox[1]],
        [carhaix.bbox[2], carhaix.bbox[3]],
      ],
      expect.objectContaining({ padding: 24 })
    )
    expect(loadRegion).not.toHaveBeenCalled()
  })

  it('does not reload anything in the France view', async () => {
    store.setState({ regionId: 'france' })
    await goToSheet(asMap(makeMap()), carhaix)
    expect(loadRegion).not.toHaveBeenCalled()
  })

  it('loads the sheet region first when another region (or a territory) is active', async () => {
    store.setState({ regionId: 'normandie' })
    const map = makeMap()
    await goToSheet(asMap(map), carhaix)
    expect(loadRegion).toHaveBeenCalledWith(expect.anything(), carhaix.regions[0])
    expect(loadRegion.mock.invocationCallOrder[0]!).toBeLessThan(
      map.fitBounds.mock.invocationCallOrder[0]!
    )
  })
})

describe('goToPlace', () => {
  const place = { label: 'Carhaix-Plouguer', kind: 'commune', lng: -3.5616, lat: 48.2686 }

  beforeEach(() => {
    loadRegion.mockClear()
    markers.length = 0
  })

  it('flies to the place at zoom 12 and drops a marker', async () => {
    store.setState({ regionId: 'bretagne' })
    const map = makeMap()
    await goToPlace(asMap(map), place)
    expect(map.flyTo).toHaveBeenCalledWith(
      expect.objectContaining({ center: [place.lng, place.lat], zoom: 12 })
    )
    expect(markers).toHaveLength(1)
    expect(markers[0]!.lngLat).toEqual([place.lng, place.lat])
  })

  it('loads the region of the place when it is not the active one', async () => {
    store.setState({ regionId: 'normandie' })
    await goToPlace(asMap(makeMap()), place)
    expect(loadRegion).toHaveBeenCalledWith(expect.anything(), 'bretagne')
  })

  it('replaces the previous marker', async () => {
    store.setState({ regionId: 'bretagne' })
    await goToPlace(asMap(makeMap()), place)
    await goToPlace(asMap(makeMap()), place)
    expect(markers).toHaveLength(2)
    expect(markers[0]!.remove).toHaveBeenCalled()
  })

  it('still flies to a place outside the sheet catalogue', async () => {
    store.setState({ regionId: 'bretagne' })
    const map = makeMap()
    await goToPlace(asMap(map), { ...place, lng: 0, lat: 0 })
    expect(loadRegion).not.toHaveBeenCalled()
    expect(map.flyTo).toHaveBeenCalled()
  })
})
