// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import type { Sheet } from '../../../config/notices.ts'

const focusSheet = vi.fn()
vi.mock('../../../map/sheets-layer.ts', () => ({
  focusSheet: (...a: unknown[]) => focusSheet(...a),
}))
const goToSheet = vi.fn()
vi.mock('../../../map/navigate.ts', () => ({ goToSheet: (...a: unknown[]) => goToSheet(...a) }))
let inView: Sheet[] = []
let center: Sheet | null = null
vi.mock('../../../map/view-sheets.ts', () => ({
  sheetsInView: () => inView,
  sheetAtCenter: () => center,
}))

import { store } from '../../../core/state.ts'
import { bus } from '../../../core/events.ts'
import { setupSheetsPage } from '../sheets-page.ts'

const sheet = (n: string, name: string): Sheet =>
  ({
    sheet: n,
    name,
    brgmName: name,
    url: `http://notice/${n}.pdf`,
    regions: ['bretagne'],
    bbox: [0, 0, 1, 1],
  }) as Sheet

type Handler = () => void
function makeMap() {
  const handlers = new Map<string, Handler>()
  return {
    map: {
      on: vi.fn((e: string, h: Handler) => void handlers.set(e, h)),
    } as unknown as maplibregl.Map,
    fire: (e: string) => handlers.get(e)?.(),
  }
}

let page: HTMLElement
let count: HTMLElement
let fire: (e: string) => void
const rows = (): HTMLElement[] => [...page.querySelectorAll<HTMLElement>('li.feuille')]

describe('sheets page', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    focusSheet.mockClear()
    goToSheet.mockClear()
    store.setState({ regionId: 'bretagne', mode: 'national' })
    inView = [sheet('0277', 'Carhaix-Plouguer'), sheet('0278', 'Rostrenen')]
    center = null
    page = document.createElement('section')
    count = document.createElement('span')
    const m = makeMap()
    fire = m.fire
    setupSheetsPage(m.map, { pages: { sheets: page } as never, sheetsCount: count })
  })

  afterEach(() => vi.useRealTimers())

  it('has a hint and lists the sheets in view with number, name and notice link', () => {
    expect(page.querySelector('.page-aide')!.textContent).toBe(
      'Survolez pour voir le contour, cliquez pour cadrer la feuille.'
    )
    expect(rows()).toHaveLength(2)
    const first = rows()[0]!
    expect(first.querySelector('.numero')!.textContent).toBe('0277')
    expect(first.querySelector('button')!.textContent).toBe('Carhaix-Plouguer')
    const link = first.querySelector('a')!
    expect(link.textContent).toBe('notice PDF')
    expect(link.getAttribute('href')).toBe('http://notice/0277.pdf')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(link.getAttribute('aria-label')).toBe('Notice de la feuille Carhaix-Plouguer (PDF)')
  })

  it('shows the count on the tab', () => {
    expect(count.textContent).toBe('2')
  })

  it('caps the list at 60 and says how many more there are', () => {
    inView = Array.from({ length: 75 }, (_, i) => sheet(String(i).padStart(4, '0'), `Feuille ${i}`))
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(rows()).toHaveLength(60)
    expect(page.querySelector('.reste')!.textContent).toBe('et 15 autres : zoomez pour les lister.')
    expect(count.textContent).toBe('75')
  })

  it('refreshes after the map stops moving, once the pause is over', () => {
    inView = [sheet('0100', 'Brest')]
    fire('moveend')
    expect(rows()).toHaveLength(2)
    vi.advanceTimersByTime(250)
    expect(rows()).toHaveLength(1)
    expect(count.textContent).toBe('1')
  })

  it('marks the sheet under the centre of the map', () => {
    center = inView[1]!
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(rows()[0]!.classList.contains('ici')).toBe(false)
    expect(rows()[1]!.classList.contains('ici')).toBe(true)
  })

  it('outlines a sheet on hover and goes back to the centre sheet on leave', () => {
    center = inView[0]!
    rows()[1]!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    expect(focusSheet).toHaveBeenLastCalledWith(expect.anything(), '0278')
    page.dispatchEvent(new MouseEvent('mouseleave'))
    expect(focusSheet).toHaveBeenLastCalledWith(expect.anything(), '0277')
    center = null
    page.dispatchEvent(new MouseEvent('mouseleave'))
    expect(focusSheet).toHaveBeenLastCalledWith(expect.anything(), null)
  })

  it('frames a sheet when its name is clicked, not when its notice link is', () => {
    rows()[1]!.querySelector('button')!.click()
    expect(goToSheet).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ sheet: '0278' })
    )
    goToSheet.mockClear()
    rows()[0]!
      .querySelector('a')!
      .addEventListener('click', (e) => e.preventDefault())
    rows()[0]!.querySelector('a')!.click()
    expect(goToSheet).not.toHaveBeenCalled()
  })

  it('explains that a raster territory has no sheet grid, with no count', () => {
    store.setState({ regionId: 'martinique' })
    inView = []
    bus.emit('region:loaded', { regionId: 'martinique' })
    expect(rows()).toHaveLength(0)
    expect(page.textContent).toContain('formations non interrogeables')
    expect(page.textContent).toContain('Pas de découpage au 1/50 000 pour ce territoire.')
    expect(count.textContent).toBe('')
  })
})
