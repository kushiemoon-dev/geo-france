import type * as maplibregl from 'maplibre-gl'

/** Neutral grey basemap so the geological colours carry the map, plus sheet grid colours. */
export function applyBasemapTheme(map: maplibregl.Map, dark: boolean): void {
  const paint = (layer: string, prop: string, value: string | number): void => {
    // paint property names are validated by MapLibre at runtime
    if (map.getLayer(layer)) map.setPaintProperty(layer, prop as never, value as never)
  }
  paint('osm-base', 'raster-saturation', dark ? -1 : -0.85)
  paint('osm-base', 'raster-brightness-max', dark ? 0.32 : 1)
  paint('osm-base', 'raster-brightness-min', dark ? 0.02 : 0.25)
  paint('osm-base', 'raster-contrast', dark ? 0.25 : -0.15)
  for (const id of ['sheets-line', 'sheet-focus']) {
    paint(id, 'line-color', dark ? '#e9edef' : '#17212B')
  }
  paint('sheets-label', 'text-color', dark ? '#ffd9d3' : '#B5281C')
  paint('sheets-label', 'text-halo-color', dark ? '#10171d' : '#ffffff')
}
