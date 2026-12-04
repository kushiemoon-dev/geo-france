import type * as maplibregl from 'maplibre-gl'
import { openFormationFeature } from '../../controls/info-panel.ts'
import { bus } from '../../core/events.ts'
import { activeLayers } from '../../map/active-layers.ts'
import { readFormationParams, withFormationParams } from '../../utils/url-hash.ts'

/**
 * A link with `&f=<notation>&p=<lat>/<lng>` reopens the sheet of that formation:
 * once the first region is loaded and drawn, read the formation at the point and
 * open it only if it is the one named (else the link is stale: clean it).
 */
export function restoreFormationFromHash(map: maplibregl.Map): void {
  const wanted = readFormationParams(location.hash)
  if (!wanted) return
  const dropParams = (): void =>
    history.replaceState(
      history.state,
      '',
      `${location.pathname}${location.search}${withFormationParams(location.hash, null)}`
    )

  const onLoaded = (): void => {
    bus.off('region:loaded', onLoaded)
    map.once('idle', () => {
      const { x, y } = map.project([wanted.lng, wanted.lat])
      const { width, height } = map.getCanvas().getBoundingClientRect()
      const layers = activeLayers(map, ['geology-fill'])
      const feature =
        x >= 0 && x <= width && y >= 0 && y <= height && layers.length > 0
          ? map.queryRenderedFeatures([x, y], { layers })[0]
          : undefined
      if (feature?.properties['NOTATION'] === wanted.f) {
        openFormationFeature(map, feature, { lng: wanted.lng, lat: wanted.lat })
      } else {
        dropParams()
      }
    })
  }
  bus.on('region:loaded', onLoaded)
}
