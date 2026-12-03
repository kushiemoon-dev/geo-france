import 'maplibre-gl/dist/maplibre-gl.css'
import './styles/index.css'
import { initTheme, getTheme } from './ui/theme.ts'
import { bus } from './core/events.ts'
import { initSentry, initPlausible } from './telemetry.ts'
import { createMap } from './map/setup.ts'
import { prefetchEnrichedFossils } from './utils/fossils-enriched.ts'
import { initRegions, loadInitialRegion } from './map/region-manager.ts'
import { DEFAULT_REGION, getRegion } from './config/regions.ts'
import { setupInfoPanel } from './controls/info-panel.ts'
import { setupConsole } from './ui/console/shell.ts'
import { addSheetsLayers } from './map/sheets-layer.ts'
import { applyBasemapTheme } from './map/basemap-theme.ts'
import { registerDipIcon } from './map/dip-icon.ts'

initSentry()
initPlausible()
initTheme()

const params = new URLSearchParams(window.location.search)
const regionParam = params.get('region') ?? ''
const initialRegionId = getRegion(regionParam) ? regionParam : DEFAULT_REGION

const map = createMap('map')

map.on('load', () => {
  map.resize()
  registerDipIcon(map)
  // The sheet grid goes in first: region layers are inserted below it.
  addSheetsLayers(map)
  applyBasemapTheme(map, getTheme() === 'dark')
  bus.on('theme:change', ({ theme }) => applyBasemapTheme(map, theme === 'dark'))
  initRegions(map, initialRegionId)
  loadInitialRegion(map, initialRegionId)
  setupConsole(map)
  setupInfoPanel(map)

  // Prefetch fossils data during browser idle time to avoid cold-load on first panel open
  if ('requestIdleCallback' in window) {
    requestIdleCallback(
      () => {
        prefetchEnrichedFossils()
      },
      { timeout: 5000 }
    )
  }
})
