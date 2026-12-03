import type * as maplibregl from 'maplibre-gl'
import { store } from '../core/state.ts'
import { DATA_REGIONS, isRasterRegion } from '../config/regions.ts'

/** Regions whose vector layers are the ones on screen (none on a raster territory). */
export function activeRegionIds(): string[] {
  const { regionId } = store.getState()
  if (regionId === 'france') return DATA_REGIONS.map((r) => r.id)
  return isRasterRegion(regionId) ? [] : [regionId]
}

/** Layers `<base>__<region>` of the active regions that exist in the style. */
export function activeLayers(map: maplibregl.Map, bases: readonly string[]): string[] {
  return activeRegionIds()
    .flatMap((id) => bases.map((base) => `${base}__${id}`))
    .filter((id) => map.getLayer(id))
}

/** Vector layers carry data only in the national mode. */
export const isVectorMode = (): boolean => store.getState().mode === 'national'
