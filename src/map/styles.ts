import type { LayerSpecification } from 'maplibre-gl'
import { buildColorExpression } from '../utils/colors.ts'
import { rockPatternExpression } from './rock-patterns.ts'

export const FILL_OPACITY = 0.65
export const HIGHLIGHT_COLOR = '#B5281C'
// Faults stay 1 px thick on the national view (below zoom 8) so they read there.
const FAULT_WIDTH = ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 3] as never
const FAULT_COLOR = '#CC0000'

const geologyFillLayer: LayerSpecification = {
  id: 'geology-fill',
  type: 'fill',
  source: 'geology',
  'source-layer': 'S_FGEOL',
  paint: {
    'fill-color': buildColorExpression() as never,
    'fill-opacity': FILL_OPACITY,
  },
}

const rockPatternLayer: LayerSpecification = {
  id: 'rock-pattern',
  type: 'fill',
  source: 'geology',
  'source-layer': 'S_FGEOL',
  filter: ['has', 'ROCK_TYPE'],
  paint: {
    'fill-pattern': rockPatternExpression() as never,
    'fill-opacity': 0.5,
  },
}

const geologyOutlineLayer: LayerSpecification = {
  id: 'geology-outline',
  type: 'line',
  source: 'geology',
  'source-layer': 'L_FGEOL',
  paint: {
    'line-color': '#333333',
    'line-width': 0.5,
    'line-opacity': 0.6,
  },
}

// Below this zoom the faults of minor order and the dips are not in the tiles.
export const STRUCT_DETAIL_MIN_ZOOM = 8

export const faultsMajorLayer: LayerSpecification = {
  id: 'faults-major',
  type: 'line',
  source: 'geology',
  'source-layer': 'L_STRUCT',
  filter: ['==', ['get', 'CODE'], 1],
  paint: {
    'line-color': FAULT_COLOR,
    'line-width': FAULT_WIDTH,
    'line-opacity': 0.8,
    'line-dasharray': [4, 2],
  },
}

export const faultsMinorLayer: LayerSpecification = {
  id: 'faults-minor',
  type: 'line',
  source: 'geology',
  'source-layer': 'L_STRUCT',
  filter: ['==', ['get', 'CODE'], 2],
  minzoom: STRUCT_DETAIL_MIN_ZOOM,
  paint: {
    'line-color': FAULT_COLOR,
    'line-width': FAULT_WIDTH,
    'line-opacity': 0.8,
    'line-dasharray': [4, 2],
  },
}

const dipPointsLayer: LayerSpecification = {
  id: 'dip-points',
  type: 'symbol',
  source: 'geology',
  'source-layer': 'P_STRUCT',
  filter: ['all', ['has', 'AZIMUT'], ['!=', ['get', 'PENDAGE'], 999]],
  layout: {
    'icon-image': 'dip-symbol',
    'icon-size': ['interpolate', ['linear'], ['zoom'], 8, 0.6, 14, 1.2],
    'icon-rotate': ['get', 'AZIMUT'],
    'icon-rotation-alignment': 'map',
    'icon-allow-overlap': true,
    'icon-ignore-placement': true,
  },
  paint: {
    'icon-color': '#000000',
    'icon-halo-color': '#ffffff',
    'icon-halo-width': 1,
  },
  minzoom: STRUCT_DETAIL_MIN_ZOOM,
}

export const surchargeLayer: LayerSpecification = {
  id: 'surcharge',
  type: 'fill',
  source: 'geology',
  'source-layer': 'S_SURCH',
  minzoom: 7,
  paint: {
    'fill-color': '#9933CC',
    'fill-opacity': 0.25,
    'fill-outline-color': '#9933CC',
  },
}

const dipLabelsLayer: LayerSpecification = {
  id: 'dip-labels',
  type: 'symbol',
  source: 'geology',
  'source-layer': 'P_STRUCT',
  filter: ['all', ['has', 'PENDAGE'], ['!=', ['get', 'PENDAGE'], 999]],
  layout: {
    'text-field': ['concat', ['to-string', ['get', 'PENDAGE']], '°'],
    'text-font': ['Noto Sans Regular'],
    'text-size': 11,
    'text-offset': [1, 0],
    'text-anchor': 'left',
    'text-allow-overlap': false,
  },
  paint: {
    'text-color': '#1a1a1a',
    'text-halo-color': '#ffffff',
    'text-halo-width': 1.5,
  },
  minzoom: 8,
}

// Tiles carry MI_PRINX, not OBJECTID: filter on it. -1 matches nothing.
const geologyHighlightLayer: LayerSpecification = {
  id: 'geology-highlight',
  type: 'line',
  source: 'geology',
  'source-layer': 'S_FGEOL',
  paint: {
    'line-color': HIGHLIGHT_COLOR,
    'line-width': 2.5,
    'line-opacity': 0.9,
  },
  filter: ['==', ['get', 'MI_PRINX'], -1],
}

const formationLabelsLayer: LayerSpecification = {
  id: 'formation-labels',
  type: 'symbol',
  source: 'geology',
  'source-layer': 'S_FGEOL',
  minzoom: 10,
  layout: {
    'text-field': ['coalesce', ['get', 'NOTATION'], ''],
    'text-font': ['Noto Sans Regular'],
    'text-size': 11,
    'text-anchor': 'center',
    'text-allow-overlap': false,
    'text-ignore-placement': false,
  },
  paint: {
    'text-color': '#1a1a1a',
    'text-halo-color': '#ffffff',
    'text-halo-width': 1.5,
  },
}

const ALL_LAYERS = [
  geologyFillLayer,
  rockPatternLayer,
  geologyOutlineLayer,
  faultsMajorLayer,
  faultsMinorLayer,
  dipPointsLayer,
  dipLabelsLayer,
  surchargeLayer,
  geologyHighlightLayer,
  formationLabelsLayer,
]

export function createLayersForRegion(regionId: string): LayerSpecification[] {
  const sourceId = `geology-${regionId}`
  return ALL_LAYERS.map((layer) => {
    const cloned = {
      ...layer,
      id: `${layer.id}__${regionId}`,
      source: sourceId,
    } as LayerSpecification
    const existingLayout = (layer as { layout?: Record<string, unknown> }).layout ?? {}
    ;(cloned as Record<string, unknown>).layout = { ...existingLayout, visibility: 'none' }
    return cloned
  })
}

export function getRegionLayerIds(regionId: string): string[] {
  return ALL_LAYERS.map((l) => `${l.id}__${regionId}`)
}
