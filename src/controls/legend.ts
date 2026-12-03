import type * as maplibregl from 'maplibre-gl'
import { LEGEND_PERIODS } from '../utils/colors.ts'
import { bus } from '../core/events.ts'
import { store } from '../core/state.ts'
import { DATA_REGIONS, isRasterRegion, rasterNoticeText } from '../config/regions.ts'
import { ROCK_TYPE_INFO } from '../utils/rock-type.ts'
import { debounce } from '../utils/debounce.ts'
import {
  buildLegendEntries,
  capEntries,
  MAX_LEGEND_ROWS,
  type LegendEntry,
} from '../utils/legend-entries.ts'

const REFRESH_DELAY_MS = 200

function renderEntry(entry: LegendEntry): HTMLElement {
  const item = document.createElement('div')
  item.className = 'legend-item'

  const swatch = document.createElement('span')
  swatch.className = 'legend-swatch'
  swatch.style.backgroundColor = entry.color

  const notation = document.createElement('span')
  notation.className = 'legend-notation'
  notation.textContent = entry.notation

  const label = document.createElement('span')
  label.className = 'legend-label legend-label-truncate'
  label.textContent = entry.label
  label.title = entry.label

  item.append(swatch, notation, label)
  return item
}

function renderRockTypes(): HTMLElement {
  const block = document.createElement('div')
  block.className = 'legend-rock-types'
  const heading = document.createElement('h4')
  heading.textContent = 'Type de roche'
  block.appendChild(heading)
  for (const { label, pattern } of Object.values(ROCK_TYPE_INFO)) {
    const item = document.createElement('div')
    item.className = 'legend-item'
    const text = document.createElement('span')
    text.className = 'legend-label'
    text.textContent = `${label} : ${pattern}`
    item.appendChild(text)
    block.appendChild(item)
  }
  return block
}

function collectFeatures(map: maplibregl.Map) {
  const layers = DATA_REGIONS.map((r) => `geology-fill__${r.id}`).filter((id) => map.getLayer(id))
  if (layers.length === 0) return []
  return map.queryRenderedFeatures({ layers })
}

export function setupLegend(map: maplibregl.Map): void {
  const container = document.createElement('div')
  container.className = 'legend-panel'

  const title = document.createElement('h3')
  title.textContent = 'Périodes géologiques'
  container.appendChild(title)

  // National legend: period swatches
  const nationalContent = document.createElement('div')
  nationalContent.className = 'legend-national'

  for (const entry of LEGEND_PERIODS) {
    const item = document.createElement('div')
    item.className = 'legend-item'

    const swatch = document.createElement('span')
    swatch.className = 'legend-swatch'
    swatch.style.backgroundColor = entry.color

    const label = document.createElement('span')
    label.className = 'legend-label'
    label.textContent = entry.label

    item.appendChild(swatch)
    item.appendChild(label)
    nationalContent.appendChild(item)
  }

  nationalContent.appendChild(renderRockTypes())
  container.appendChild(nationalContent)

  // Local legend: formations visible in the viewport
  const localContent = document.createElement('div')
  localContent.className = 'legend-local'
  localContent.style.display = 'none'

  const localList = document.createElement('div')
  localList.className = 'legend-list'

  const emptyMsg = document.createElement('p')
  emptyMsg.className = 'legend-empty'
  emptyMsg.textContent = 'Aucune formation dans la vue'

  localContent.append(localList, emptyMsg)
  container.appendChild(localContent)

  // Raster territories: no formations to list, only the notice
  const rasterContent = document.createElement('p')
  rasterContent.className = 'legend-raster'
  rasterContent.style.display = 'none'
  container.appendChild(rasterContent)

  let rasterActive = false

  const showMode = (mode: string): void => {
    const local = mode === 'local'
    title.textContent = local ? 'Legende BRGM 1/50k' : 'Périodes géologiques'
    nationalContent.style.display = local ? 'none' : ''
    localContent.style.display = local ? '' : 'none'
  }

  const applyRegion = (regionId: string): void => {
    rasterActive = isRasterRegion(regionId)
    rasterContent.style.display = rasterActive ? '' : 'none'
    if (rasterActive) {
      rasterContent.textContent = rasterNoticeText(regionId)
      nationalContent.style.display = 'none'
      localContent.style.display = 'none'
    } else {
      showMode(store.getState().mode)
    }
  }

  const refresh = (): void => {
    if (rasterActive || store.getState().mode !== 'local') return
    const { shown, hidden } = capEntries(buildLegendEntries(collectFeatures(map)), MAX_LEGEND_ROWS)
    const rows: HTMLElement[] = shown.map(renderEntry)
    if (hidden > 0) {
      const more = document.createElement('div')
      more.className = 'legend-more'
      more.textContent = `+${hidden} autres formations, zoomer pour détailler`
      rows.push(more)
    }
    localList.replaceChildren(...rows)
    emptyMsg.style.display = shown.length === 0 ? '' : 'none'
  }

  const scheduleRefresh = debounce(refresh, REFRESH_DELAY_MS)
  map.on('moveend', scheduleRefresh)
  map.on('sourcedata', (e) => {
    if (e.sourceId !== 'brgm-wms' && e.sourceId !== 'brgm-overseas' && e.isSourceLoaded)
      scheduleRefresh()
  })
  bus.on('region:loaded', scheduleRefresh)

  bus.on('mode:change', ({ mode }) => {
    if (rasterActive) return
    showMode(mode)
    if (mode === 'local') refresh()
  })
  bus.on('region:loaded', () => applyRegion(store.getState().regionId))

  document.body.appendChild(container)
  applyRegion(store.getState().regionId)
}
