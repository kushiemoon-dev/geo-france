import type { LngLatBoundsLike, LngLatLike } from 'maplibre-gl'

export interface RegionConfig {
  id: string
  name: string
  bounds: LngLatBoundsLike
  center: LngLatLike
  zoom: number
  /** Raster-only territory: BRGM printed geological map served by WMS */
  wms?: {
    layers: string
    minzoom: number
    maxzoom?: number
    scaleNote?: string
  }
}

const WMS_TILE_PX = 512
const WMS_PIXEL_M = 0.00028
const EQUATOR_LENGTH_M = 40075016.69

/** Tile zoom range for which the server draws between minScale (finest) and maxScale (coarsest). */
export function zoomRangeForScales(
  minScale: number,
  maxScale: number,
  px: number = WMS_TILE_PX
): { minzoom: number; maxzoom: number } {
  const zoomFor = (scale: number): number =>
    Math.log2(EQUATOR_LENGTH_M / (scale * px * WMS_PIXEL_M))
  return { minzoom: Math.ceil(zoomFor(maxScale)), maxzoom: Math.floor(zoomFor(minScale)) }
}

export const REGIONS: readonly RegionConfig[] = [
  {
    id: 'france',
    name: 'France entière',
    bounds: [
      [-5.5, 41.0],
      [10.0, 51.5],
    ] as LngLatBoundsLike,
    center: [2.2, 46.6] as LngLatLike,
    zoom: 6,
  },
  {
    id: 'auvergne-rhone-alpes',
    name: 'Auvergne-Rhone-Alpes',
    bounds: [
      [2.0, 44.0],
      [7.2, 46.8],
    ],
    center: [4.5, 45.4],
    zoom: 7,
  },
  {
    id: 'bourgogne-franche-comte',
    name: 'Bourgogne-Franche-Comte',
    bounds: [
      [2.8, 46.0],
      [7.1, 48.4],
    ],
    center: [5.0, 47.2],
    zoom: 7,
  },
  {
    id: 'bretagne',
    name: 'Bretagne',
    bounds: [
      [-5.2, 47.2],
      [-0.8, 48.9],
    ],
    center: [-3.0, 48.1],
    zoom: 8,
  },
  {
    id: 'centre-val-de-loire',
    name: 'Centre-Val de Loire',
    bounds: [
      [0.0, 46.3],
      [3.1, 48.6],
    ],
    center: [1.5, 47.5],
    zoom: 7,
  },
  {
    id: 'corse',
    name: 'Corse',
    bounds: [
      [8.5, 41.3],
      [9.6, 43.1],
    ],
    center: [9.1, 42.2],
    zoom: 8,
  },
  {
    id: 'grand-est',
    name: 'Grand Est',
    bounds: [
      [3.3, 47.4],
      [8.3, 50.2],
    ],
    center: [5.8, 48.8],
    zoom: 7,
  },
  {
    id: 'hauts-de-france',
    name: 'Hauts-de-France',
    bounds: [
      [1.3, 48.8],
      [4.3, 51.1],
    ],
    center: [2.8, 49.9],
    zoom: 7,
  },
  {
    id: 'ile-de-france',
    name: 'Ile-de-France',
    bounds: [
      [1.4, 48.1],
      [3.6, 49.3],
    ],
    center: [2.5, 48.7],
    zoom: 9,
  },
  {
    id: 'normandie',
    name: 'Normandie',
    bounds: [
      [-2.0, 48.0],
      [1.8, 49.8],
    ],
    center: [-0.5, 48.85],
    zoom: 8,
  },
  {
    id: 'nouvelle-aquitaine',
    name: 'Nouvelle-Aquitaine',
    bounds: [
      [-1.8, 42.8],
      [2.6, 46.9],
    ],
    center: [0.4, 44.8],
    zoom: 7,
  },
  {
    id: 'occitanie',
    name: 'Occitanie',
    bounds: [
      [-0.4, 42.3],
      [4.8, 45.1],
    ],
    center: [2.2, 43.7],
    zoom: 7,
  },
  {
    id: 'pays-de-la-loire',
    name: 'Pays de la Loire',
    bounds: [
      [-2.6, 46.2],
      [0.9, 48.5],
    ],
    center: [-0.9, 47.3],
    zoom: 8,
  },
  {
    id: 'provence-alpes-cote-dazur',
    name: "Provence-Alpes-Cote d'Azur",
    bounds: [
      [4.2, 42.9],
      [7.7, 45.1],
    ],
    center: [5.9, 44.0],
    zoom: 7,
  },
  {
    id: 'guadeloupe',
    name: 'Guadeloupe',
    bounds: [
      [-61.82, 15.85],
      [-61.0, 16.52],
    ],
    center: [-61.41, 16.18],
    zoom: 10.1,
    wms: { layers: 'GEOL_GUAD_ANNE', ...zoomRangeForScales(9000, 251000) },
  },
  {
    id: 'martinique',
    name: 'Martinique',
    bounds: [
      [-61.25, 14.38],
      [-60.8, 14.89],
    ],
    center: [-61.02, 14.64],
    zoom: 10.1,
    wms: { layers: 'GEOL_MART', ...zoomRangeForScales(9000, 251000) },
  },
  {
    id: 'guyane',
    name: 'Guyane',
    bounds: [
      [-54.6, 2.1],
      [-51.6, 5.8],
    ],
    center: [-53.1, 3.95],
    zoom: 8.1,
    wms: {
      layers: 'GEOL_GUYTest',
      ...zoomRangeForScales(99000, 1000000),
      scaleNote: 'Échelle 1/500 000',
    },
  },
  {
    id: 'reunion',
    name: 'La Réunion',
    bounds: [
      [55.2, -21.4],
      [55.85, -20.85],
    ],
    center: [55.53, -21.12],
    zoom: 9.1,
    wms: { layers: 'GEOL_REU_100K,GEOL_REU_50K', ...zoomRangeForScales(9000, 501000) },
  },
  {
    id: 'mayotte',
    name: 'Mayotte',
    bounds: [
      [45.0, -13.02],
      [45.32, -12.63],
    ],
    center: [45.16, -12.83],
    zoom: 11.1,
    wms: { layers: 'GEOL_MYT_30K', ...zoomRangeForScales(9000, 101000) },
  },
]

export const FRANCE_CENTER: LngLatLike = [2.2, 46.6]
export const DEFAULT_REGION = 'france'

export function getRegion(id: string): RegionConfig | undefined {
  return REGIONS.find((r) => r.id === id)
}

export const DATA_REGIONS: readonly RegionConfig[] = REGIONS.filter(
  (r) => r.id !== 'france' && !r.wms
)

export const RASTER_NOTICE = 'Carte BRGM en image, formations non interrogeables'

export function isRasterRegion(id: string): boolean {
  return getRegion(id)?.wms !== undefined
}

/** Notice shown by the controls disabled on a raster territory, with its scale note if any. */
export function rasterNoticeText(id: string): string {
  const scaleNote = getRegion(id)?.wms?.scaleNote
  return scaleNote ? `${RASTER_NOTICE}. ${scaleNote}` : RASTER_NOTICE
}
