import * as maplibregl from 'maplibre-gl'
import { Protocol } from 'pmtiles'
import { FRANCE_CENTER } from '../config/regions.ts'
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

const DEFAULT_ZOOM = 6

export function createMap(container: string): maplibregl.Map {
  // With Vite, import.meta.url inside maplibre-gl's own module graph doesn't
  // resolve to the built worker chunk, so the worker 404s (silently, as an
  // HTML SPA-fallback response) unless its URL is set explicitly.
  maplibregl.setWorkerUrl(maplibreWorkerUrl)

  // Register PMTiles protocol
  const protocol = new Protocol()
  maplibregl.addProtocol('pmtiles', protocol.tile)

  const map = new maplibregl.Map({
    container,
    style: {
      version: 8,
      glyphs: '/fonts/{fontstack}/{range}.pbf',
      sources: {
        osm: {
          type: 'raster',
          tiles: [
            'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
            'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png',
          ],
          tileSize: 256,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxzoom: 19,
        },
      },
      layers: [
        {
          id: 'osm-base',
          type: 'raster',
          source: 'osm',
          paint: {},
        },
      ],
    },
    center: FRANCE_CENTER,
    zoom: DEFAULT_ZOOM,
    // Low enough to frame all of France in a map shortened by the instrument panel.
    minZoom: 4,
    maxZoom: 16,
    maxPitch: 0,
    // `#z=<zoom>/<lat>/<lng>`, written with replaceState: the back button is not filled.
    hash: 'z',
  })

  // North-up only: the console has no compass button to undo a rotation, and the
  // scale and the sheet outlines assume it.
  map.dragRotate.disable()
  map.touchZoomRotate.disableRotation()
  map.keyboard.disableRotation()

  return map
}
