import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { store } from '../../core/state.ts'
import { FILL_OPACITY } from '../styles.ts'
import { LAYER_GROUPS, isGroupVisible, setLayerGroupVisible } from '../layer-groups.ts'

function makeMap(existing: string[]) {
  return {
    getLayer: vi.fn((id: string) => (existing.includes(id) ? {} : undefined)),
    setLayoutProperty: vi.fn(),
    setPaintProperty: vi.fn(),
  }
}
const asMap = (m: ReturnType<typeof makeMap>) => m as unknown as maplibregl.Map
const group = (id: string) => LAYER_GROUPS.find((g) => g.id === id)!

describe('LAYER_GROUPS', () => {
  it('lists the six vector groups with their French labels', () => {
    expect(LAYER_GROUPS.map((g) => g.label)).toEqual([
      'Formations',
      'Contours',
      'Codes des formations',
      'Failles et contacts',
      'Pendages',
      'Surcharges',
    ])
  })
})

describe('isGroupVisible', () => {
  it('reads the stored state of the first layer, visible when unknown', () => {
    expect(isGroupVisible(group('labels'), { 'formation-labels': false })).toBe(false)
    expect(isGroupVisible(group('contours'), {})).toBe(true)
    expect(isGroupVisible(group('dips'), { 'dip-points': false })).toBe(false)
  })
})

describe('setLayerGroupVisible', () => {
  beforeEach(() => {
    store.setState({
      mode: 'national',
      regionId: 'bretagne',
      layers: { 'geology-fill': true, 'dip-points': true },
    })
  })

  it('hides every layer of the group on the active region and records it in the store', () => {
    const map = makeMap(['dip-points__bretagne', 'dip-labels__bretagne', 'dip-points__normandie'])
    setLayerGroupVisible(asMap(map), group('dips'), false)
    expect(map.setLayoutProperty).toHaveBeenCalledWith('dip-points__bretagne', 'visibility', 'none')
    expect(map.setLayoutProperty).toHaveBeenCalledWith('dip-labels__bretagne', 'visibility', 'none')
    expect(map.setLayoutProperty).toHaveBeenCalledTimes(2)
    expect(store.getState().layers['dip-points']).toBe(false)
    expect(store.getState().layers['dip-labels']).toBe(false)
  })

  it('keeps the other recorded layers', () => {
    setLayerGroupVisible(asMap(makeMap([])), group('dips'), false)
    expect(store.getState().layers['geology-fill']).toBe(true)
  })

  it('uses fill-opacity for the formations, never layout visibility alone', () => {
    const map = makeMap(['geology-fill__bretagne', 'rock-pattern__bretagne'])
    setLayerGroupVisible(asMap(map), group('formations'), false)
    expect(map.setPaintProperty).toHaveBeenCalledWith('geology-fill__bretagne', 'fill-opacity', 0)
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      'geology-fill__bretagne',
      'visibility',
      'visible'
    )
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      'rock-pattern__bretagne',
      'visibility',
      'none'
    )
    setLayerGroupVisible(asMap(map), group('formations'), true)
    expect(map.setPaintProperty).toHaveBeenLastCalledWith(
      'geology-fill__bretagne',
      'fill-opacity',
      FILL_OPACITY
    )
  })

  it('covers every loaded region in the France view', () => {
    store.setState({ regionId: 'france' })
    const map = makeMap(['surcharge__bretagne', 'surcharge__normandie'])
    setLayerGroupVisible(asMap(map), group('surcharge'), false)
    expect(map.setLayoutProperty).toHaveBeenCalledTimes(2)
  })
})
