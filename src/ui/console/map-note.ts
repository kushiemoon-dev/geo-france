import type * as maplibregl from 'maplibre-gl'
import { isRasterRegion, rasterNoticeText } from '../../config/regions.ts'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { LOCAL_MIN_ZOOM } from '../../map/map-mode.ts'
import type { ConsoleParts } from './shell.ts'

/** What the map itself cannot tell: raster territories and printed sheets that appear when zoomed in. */
export function setupMapNote(map: maplibregl.Map, { note }: Pick<ConsoleParts, 'note'>): void {
  const text = (): string => {
    const { mode, regionId } = store.getState()
    if (isRasterRegion(regionId)) return rasterNoticeText(regionId)
    if (mode === 'local' && map.getZoom() < LOCAL_MIN_ZOOM) {
      return 'Zoomez pour afficher les feuilles imprimées.'
    }
    return ''
  }

  const update = (): void => {
    note.textContent = text()
    note.hidden = note.textContent === ''
  }

  map.on('zoomend', update)
  bus.on('mode:change', update)
  bus.on('region:loaded', update)
  update()
}
