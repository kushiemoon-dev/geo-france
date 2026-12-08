// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import { SHEETS, type Sheet } from '../../../config/notices.ts'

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
    expect(page.querySelector('.page-aide')!.textContent).toContain(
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

  it('lists every sheet of the view, with no "autres" line', () => {
    inView = Array.from({ length: 1000 }, (_, i) =>
      sheet(String(i).padStart(4, '0'), `Feuille ${i}`)
    )
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(rows()).toHaveLength(1000)
    expect(page.querySelector('.reste')).toBeNull()
    expect(count.textContent).toBe('1000')
  })

  describe('filter', () => {
    const filter = (value: string): void => {
      const input = page.querySelector<HTMLInputElement>('input[type=search]')!
      input.value = value
      input.dispatchEvent(new Event('input'))
    }

    beforeEach(() => {
      inView = [
        sheet('0171', 'Caen'),
        sheet('0170', 'Bayeux'),
        sheet('0559', "Île d'Yeu"),
        sheet('0277', 'Carhaix-Plouguer'),
      ]
      bus.emit('region:loaded', { regionId: 'bretagne' })
    })

    it('has a labelled search field', () => {
      const input = page.querySelector<HTMLInputElement>('input[type=search]')!
      expect(input.placeholder).toBe('Filtrer par nom ou numéro')
      expect(page.querySelector('label.sr-only')!.textContent).toBe('Filtrer les feuilles')
    })

    it('finds a name, ignoring case', () => {
      filter('caen')
      expect(rows().map((r) => r.dataset.sheet)).toEqual(['0171'])
    })

    it('finds a number by its start', () => {
      filter('017')
      expect(rows().map((r) => r.dataset.sheet)).toEqual(['0171', '0170'])
    })

    it('ignores accents', () => {
      filter('ile')
      expect(rows().map((r) => r.dataset.sheet)).toEqual(['0559'])
    })

    it('keeps the filter when the map moves, and the tab count unfiltered', () => {
      filter('caen')
      inView = [...inView, sheet('0172', 'Caen-Nord')]
      fire('moveend')
      vi.advanceTimersByTime(300)
      expect(rows()).toHaveLength(2)
      expect(count.textContent).toBe('5')
    })

    it('keeps hovering and clicking working on the filtered rows', () => {
      filter('caen')
      rows()[0]!.querySelector('button')!.click()
      expect(goToSheet).toHaveBeenCalledTimes(1)
    })
  })

  it('tells that the notices are served over http only', () => {
    expect(page.querySelector('.page-aide')!.textContent).toContain(
      'Les notices sont servies par le site du BRGM, en http seulement.'
    )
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

  describe('numbers without a map', () => {
    const gapRows = (): HTMLElement[] => [...page.querySelectorAll<HTMLElement>('li.sans-carte')]
    const gap = (): HTMLElement | undefined =>
      gapRows().find((li) => li.querySelector('.numero')!.textContent === '0054 à 0056')
    const filterBy = (value: string): void => {
      const input = page.querySelector<HTMLInputElement>('#filtre-feuilles')!
      input.value = value
      input.dispatchEvent(new Event('input'))
    }

    beforeEach(() => {
      inView = [...SHEETS]
      bus.emit('region:loaded', { regionId: 'bretagne' })
    })

    it('lists the 48 gaps between their neighbours, and counts only real sheets', () => {
      expect(gapRows()).toHaveLength(48)
      expect(rows()).toHaveLength(1059)
      expect(count.textContent).toBe('1059')
      const row = gap()!
      expect(row.previousElementSibling!.getAttribute('data-sheet')).toBe('0053')
      expect(row.nextElementSibling!.getAttribute('data-sheet')).toBe('0057')
      expect(row.textContent).toContain('pas de carte au 1/50 000 (en mer ou non publiée)')
    })

    it('has no button, link or sheet id, and hovering it outlines nothing', () => {
      const row = gap()!
      expect(row.querySelector('button, a')).toBeNull()
      expect(row.hasAttribute('data-sheet')).toBe(false)
      row.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      expect(focusSheet).not.toHaveBeenCalled()
    })

    it('keeps a gap on a number filter and hides it on a name filter', () => {
      filterBy('005')
      expect(gap()).toBeDefined()
      filterBy(SHEETS.find((s) => s.sheet === '0053')!.name)
      expect(gap()).toBeUndefined()
    })

    it('hides a gap whose upper neighbour is out of view', () => {
      inView = SHEETS.filter((s) => s.sheet !== '0057')
      bus.emit('region:loaded', { regionId: 'bretagne' })
      expect(gap()).toBeUndefined()
    })
  })
})
