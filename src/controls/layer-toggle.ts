import type * as maplibregl from 'maplibre-gl'
import { bus } from '../core/events.ts'
import { store } from '../core/state.ts'
import { DATA_REGIONS, isRasterRegion } from '../config/regions.ts'
import { FILL_OPACITY } from '../map/styles.ts'

interface LayerGroup {
  readonly id: string
  readonly label: string
  readonly baseLayerIds: readonly string[]
  visible: boolean
}

const LAYER_GROUPS: LayerGroup[] = [
  {
    id: 'formations',
    label: 'Formations géologiques',
    baseLayerIds: ['geology-fill', 'rock-pattern', 'geology-highlight'],
    visible: true,
  },
  {
    id: 'contours',
    label: 'Contours formations',
    baseLayerIds: ['geology-outline'],
    visible: true,
  },
  { id: 'labels', label: 'Noms de formations', baseLayerIds: ['formation-labels'], visible: false },
  {
    id: 'faults',
    label: 'Failles & contacts',
    baseLayerIds: ['faults-major', 'faults-minor'],
    visible: true,
  },
  { id: 'dips', label: 'Pendages', baseLayerIds: ['dip-points', 'dip-labels'], visible: true },
  { id: 'surcharge', label: 'Surcharges', baseLayerIds: ['surcharge'], visible: true },
]

function getActiveRegionIds(): string[] {
  const { regionId } = store.getState()
  if (regionId === 'france') return DATA_REGIONS.map((r) => r.id)
  return regionId ? [regionId] : [DATA_REGIONS[0]?.id ?? '']
}

function toggleLayerGroup(map: maplibregl.Map, group: LayerGroup): void {
  const visibility = group.visible ? 'visible' : 'none'
  const layerUpdates: Record<string, boolean> = {}

  for (const baseId of group.baseLayerIds) {
    for (const regionId of getActiveRegionIds()) {
      const layerId = `${baseId}__${regionId}`
      if (map.getLayer(layerId)) {
        if (baseId === 'geology-fill') {
          // Use fill-opacity (not layout visibility) to match hideVectorLayers + restoreVectorLayers
          map.setPaintProperty(layerId, 'fill-opacity', group.visible ? FILL_OPACITY : 0)
          // Also sync layout visibility so any prior mode round-trip doesn't leave it hidden
          map.setLayoutProperty(layerId, 'visibility', 'visible')
        } else {
          map.setLayoutProperty(layerId, 'visibility', visibility)
        }
      }
    }
    layerUpdates[baseId] = group.visible
  }

  store.setState({ layers: { ...store.getState().layers, ...layerUpdates } })
}

export function setupLayerToggle(map: maplibregl.Map): void {
  const container = document.createElement('div')
  container.className = 'layer-toggle-panel'

  const title = document.createElement('h3')
  title.textContent = 'Couches'
  container.appendChild(title)

  for (const group of LAYER_GROUPS) {
    const label = document.createElement('label')
    label.className = 'layer-toggle-item'

    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = group.visible

    checkbox.addEventListener('change', () => {
      group.visible = checkbox.checked
      toggleLayerGroup(map, group)
    })

    const span = document.createElement('span')
    span.textContent = group.label

    label.appendChild(checkbox)
    label.appendChild(span)
    container.appendChild(label)
  }

  // Hidden in local mode and on raster territories (nothing to toggle there)
  const updateVisibility = (): void => {
    const { mode, regionId } = store.getState()
    container.style.display = mode === 'national' && !isRasterRegion(regionId) ? 'block' : 'none'
  }

  updateVisibility()
  bus.on('mode:change', updateVisibility)
  bus.on('region:loaded', updateVisibility)

  document.body.appendChild(container)
}
