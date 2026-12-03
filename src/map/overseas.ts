import type * as maplibregl from 'maplibre-gl'
import type { RegionConfig } from '../config/regions.ts'
import { showToast } from '../ui/shared/toast.ts'

const SOURCE_ID = 'brgm-overseas'
const LAYER_ID = 'brgm-overseas-layer'
const LAYER_OPACITY = 0.85
const ATTRIBUTION =
  '&copy; <a href="https://www.brgm.fr">BRGM</a>, carte géologique imprimée, Licence Ouverte Etalab 2.0'

let errorHandled = false
let errorToastShown = false

export function overseasTileUrl(layers: string): string {
  return (
    'https://geoservices.brgm.fr/geologie?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap' +
    `&LAYERS=${layers}&STYLES=&CRS=EPSG:3857&FORMAT=image/png&TRANSPARENT=true` +
    '&WIDTH=512&HEIGHT=512&BBOX={bbox-epsg-3857}'
  )
}

function watchErrors(map: maplibregl.Map): void {
  if (errorHandled) return
  errorHandled = true
  map.on('error', (e: unknown) => {
    const err = e as { sourceId?: string }
    if (err.sourceId === SOURCE_ID && !errorToastShown) {
      errorToastShown = true
      showToast('Certaines tuiles de la carte BRGM sont indisponibles', 'warning')
    }
  })
}

export function hideOverseas(map: maplibregl.Map): void {
  if (map.getLayer(LAYER_ID)) map.removeLayer(LAYER_ID)
  if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID)
}

export function showOverseas(map: maplibregl.Map, region: RegionConfig): void {
  const wms = region.wms
  if (!wms) return
  hideOverseas(map)
  watchErrors(map)
  map.addSource(SOURCE_ID, {
    type: 'raster',
    tiles: [overseasTileUrl(wms.layers)],
    tileSize: 256,
    minzoom: wms.minzoom,
    ...(wms.maxzoom !== undefined && { maxzoom: wms.maxzoom }),
    attribution: ATTRIBUTION,
  })
  map.addLayer({
    id: LAYER_ID,
    type: 'raster',
    source: SOURCE_ID,
    paint: { 'raster-opacity': LAYER_OPACITY },
  })
}
