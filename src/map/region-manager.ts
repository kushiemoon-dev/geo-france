import type * as maplibregl from 'maplibre-gl'
import { DATA_REGIONS, getRegion, isRasterRegion, type RegionConfig } from '../config/regions.ts'
import { createLayersForRegion, getRegionLayerIds } from './styles.ts'
import { ensureModeAfterRegionLoad, setMapMode } from './map-mode.ts'
import { showOverseas, hideOverseas } from './overseas.ts'
import { ensureRockPatterns } from './rock-patterns.ts'
import { showMapLoading, hideMapLoading } from '../ui/shared/loading.ts'
import { showToast } from '../ui/shared/toast.ts'
import { store } from '../core/state.ts'
import { bus } from '../core/events.ts'
import { version as APP_VERSION } from '../../package.json'

let loadSeq = 0
let cancelPendingLoad: (() => void) | null = null
let currentRegionId: string | null = null
const initializedRegions = new Set<string>()

function getSourceId(regionId: string): string {
  return `geology-${regionId}`
}

function addRegionToMap(map: maplibregl.Map, regionId: string): void {
  if (initializedRegions.has(regionId)) return
  initializedRegions.add(regionId)

  const sourceId = getSourceId(regionId)
  if (!map.getSource(sourceId)) {
    map.addSource(sourceId, {
      type: 'vector',
      url: `pmtiles:///data/${regionId}.pmtiles?v=${APP_VERSION}`,
    })
  }
  ensureRockPatterns(map)
  // The sheet grid stays above the geology once it exists.
  const beforeId = map.getLayer('sheets-line') ? 'sheets-line' : undefined
  for (const layer of createLayersForRegion(regionId)) {
    if (!map.getLayer(layer.id)) {
      map.addLayer(layer, beforeId)
    }
  }
}

export function initRegions(map: maplibregl.Map, initialRegionId: string): void {
  if (initialRegionId === 'france') {
    // France view: load all 13 regions, existing behaviour unchanged
    for (const region of DATA_REGIONS) {
      addRegionToMap(map, region.id)
    }
  } else if (!isRasterRegion(initialRegionId)) {
    // Single-region launch: only load the requested region
    addRegionToMap(map, initialRegionId)
  }
}

export async function ensureRegionInitialized(
  map: maplibregl.Map,
  regionId: string
): Promise<void> {
  if (initializedRegions.has(regionId)) return
  addRegionToMap(map, regionId)

  // Wait for the source to be available
  const sourceId = getSourceId(regionId)
  if (map.isSourceLoaded(sourceId)) return

  await new Promise<void>((resolve) => {
    const onSourceData = (e: maplibregl.MapSourceDataEvent) => {
      if (e.sourceId === sourceId && e.isSourceLoaded) {
        map.off('sourcedata', onSourceData)
        resolve()
      }
    }
    map.on('sourcedata', onSourceData)
  })
}

function setRegionVisibility(
  map: maplibregl.Map,
  regionId: string,
  visibility: 'visible' | 'none'
): void {
  for (const layerId of getRegionLayerIds(regionId)) {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', visibility)
    }
  }
}

function hideAllRegions(map: maplibregl.Map): void {
  for (const region of DATA_REGIONS) {
    setRegionVisibility(map, region.id, 'none')
  }
}

function loadRasterRegion(map: maplibregl.Map, region: RegionConfig): void {
  if (store.getState().mode === 'local') setMapMode(map, 'national')
  hideAllRegions(map)
  hideMapLoading()
  showOverseas(map, region)
  currentRegionId = region.id
  store.setState({ regionId: region.id, loading: false })
  map.jumpTo({ center: region.center, zoom: region.zoom })
  bus.emit('region:loaded', { regionId: region.id })
}

export async function loadRegion(map: maplibregl.Map, regionId: string): Promise<void> {
  const region = getRegion(regionId)
  if (!region) {
    showToast(`Region inconnue : ${regionId}`, 'error')
    return
  }

  // Any new request invalidates loads still awaiting their sources.
  const seq = ++loadSeq
  if (regionId === currentRegionId) return
  cancelPendingLoad?.()
  cancelPendingLoad = null

  if (region.wms) {
    loadRasterRegion(map, region)
    return
  }

  if (regionId === 'france') {
    // National view stacks all 13 regional PMTiles (~851MB), no spinner shown, matches prod.
    await Promise.all(DATA_REGIONS.map((r) => ensureRegionInitialized(map, r.id)))
    if (seq !== loadSeq) return
    hideOverseas(map)
    hideAllRegions(map)
    for (const r of DATA_REGIONS) {
      setRegionVisibility(map, r.id, 'visible')
    }
    currentRegionId = regionId
    store.setState({ regionId, loading: false })
    map.fitBounds(region.bounds, { padding: 40, duration: 1000 })
    bus.emit('region:loaded', { regionId })
    return
  }

  await ensureRegionInitialized(map, regionId)
  if (seq !== loadSeq) return

  hideOverseas(map)
  hideAllRegions(map)

  store.setState({ loading: true, regionId })
  showMapLoading(`Chargement ${region.name}...`)

  setRegionVisibility(map, regionId, 'visible')
  ensureModeAfterRegionLoad(map)
  currentRegionId = regionId

  const sourceId = getSourceId(regionId)
  const isAlreadyLoaded = map.isSourceLoaded(sourceId)
  if (isAlreadyLoaded) {
    hideMapLoading()
    store.setState({ loading: false })
    bus.emit('region:loaded', { regionId })
  } else {
    const onSourceData = (e: maplibregl.MapSourceDataEvent) => {
      if (e.sourceId === sourceId && e.isSourceLoaded) {
        map.off('sourcedata', onSourceData)
        clearTimeout(loadTimeout)
        hideMapLoading()
        store.setState({ loading: false })
        bus.emit('region:loaded', { regionId })
      }
    }
    const loadTimeout = setTimeout(() => {
      map.off('sourcedata', onSourceData)
      hideMapLoading()
      store.setState({ loading: false })
      showToast(`Chargement ${region.name} trop long`, 'warning')
    }, 15000)
    map.on('sourcedata', onSourceData)
    cancelPendingLoad = () => {
      map.off('sourcedata', onSourceData)
      clearTimeout(loadTimeout)
    }
  }

  map.fitBounds(region.bounds, { padding: 40, duration: 1000 })
}

export function getCurrentRegionId(): string | null {
  return currentRegionId
}

export function loadInitialRegion(map: maplibregl.Map, regionId: string): void {
  loadRegion(map, regionId)
}

/** For test isolation only: resets module-level state between tests */
export function _resetInitializedRegions(): void {
  initializedRegions.clear()
}
