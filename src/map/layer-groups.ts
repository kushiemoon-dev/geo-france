import type * as maplibregl from 'maplibre-gl'
import { store } from '../core/state.ts'
import { activeLayers } from './active-layers.ts'
import { FILL_OPACITY } from './styles.ts'

export interface LayerGroup {
  readonly id: string
  readonly label: string
  readonly baseLayerIds: readonly string[]
}

export const LAYER_GROUPS: readonly LayerGroup[] = [
  {
    id: 'formations',
    label: 'Formations',
    baseLayerIds: ['geology-fill', 'rock-pattern', 'geology-highlight'],
  },
  { id: 'contours', label: 'Contours', baseLayerIds: ['geology-outline'] },
  { id: 'labels', label: 'Codes des formations', baseLayerIds: ['formation-labels'] },
  { id: 'faults', label: 'Failles et contacts', baseLayerIds: ['faults-major', 'faults-minor'] },
  { id: 'dips', label: 'Pendages', baseLayerIds: ['dip-points', 'dip-labels'] },
  { id: 'surcharge', label: 'Surcharges', baseLayerIds: ['surcharge'] },
]

/** A group is visible unless its first layer is recorded as hidden. */
export function isGroupVisible(
  group: LayerGroup,
  layers: Readonly<Record<string, boolean>>
): boolean {
  return layers[group.baseLayerIds[0]!] ?? true
}

/** Shows or hides a group on the active regions and records it in the store. */
export function setLayerGroupVisible(
  map: maplibregl.Map,
  group: LayerGroup,
  visible: boolean
): void {
  const recorded: Record<string, boolean> = {}
  for (const base of group.baseLayerIds) {
    for (const layerId of activeLayers(map, [base])) {
      if (base === 'geology-fill') {
        // Fill visibility goes through fill-opacity, consistent with the map mode switch.
        map.setPaintProperty(layerId, 'fill-opacity', visible ? FILL_OPACITY : 0)
        map.setLayoutProperty(layerId, 'visibility', 'visible')
      } else {
        map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none')
      }
    }
    recorded[base] = visible
  }
  store.setState({ layers: { ...store.getState().layers, ...recorded } })
}
