import type * as maplibregl from 'maplibre-gl'
import { SHEETS, type Notice } from '../config/notices.ts'
import { bus } from '../core/events.ts'
import { store } from '../core/state.ts'
import { isRasterRegion, rasterNoticeText } from '../config/regions.ts'
import { debounce } from '../utils/debounce.ts'
import { escapeHtml } from '../utils/html.ts'
import { filterSheetsInView } from '../utils/sheets-in-view.ts'

const MOVE_DEBOUNCE_MS = 200

function buildNoticeHtml(notice: Notice): string {
  const label = escapeHtml(`${notice.sheet} - ${notice.name}`)
  return `<a href="${escapeHtml(notice.url)}" target="_blank" rel="noopener noreferrer">${label}</a>`
}

function renderNotices(container: HTMLElement, notices: readonly Notice[]): void {
  const header = container.querySelector('.notices-header') as HTMLElement
  header.textContent = `Notices (${notices.length})`

  const fragment = document.createDocumentFragment()
  for (const notice of notices) {
    const item = document.createElement('div')
    item.className = 'notices-item'
    item.innerHTML = buildNoticeHtml(notice)
    fragment.appendChild(item)
  }

  const list = container.querySelector('.notices-list') as HTMLElement
  list.replaceChildren(fragment)
}

function renderRasterNotice(container: HTMLElement, regionId: string): void {
  const header = container.querySelector('.notices-header') as HTMLElement
  header.textContent = 'Notices'
  const note = document.createElement('p')
  note.textContent = rasterNoticeText(regionId)
  const list = container.querySelector('.notices-list') as HTMLElement
  list.replaceChildren(note)
}

export function setupNoticesPanel(map: maplibregl.Map): void {
  const container = document.createElement('div')
  container.className = 'notices-panel'

  const header = document.createElement('h3')
  header.className = 'notices-header'
  container.appendChild(header)

  const list = document.createElement('div')
  list.className = 'notices-list'
  container.appendChild(list)

  document.body.appendChild(container)

  const update = (): void => {
    const { regionId } = store.getState()
    if (isRasterRegion(regionId)) {
      renderRasterNotice(container, regionId)
      return
    }
    const b = map.getBounds()
    const view = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()] as const
    // The france view lists every sheet in view; a region lists only its own
    const only = regionId === 'france' ? undefined : regionId
    renderNotices(container, filterSheetsInView(SHEETS, view, only))
  }

  update()
  map.on('moveend', debounce(update, MOVE_DEBOUNCE_MS))
  bus.on('region:loaded', update)
}
