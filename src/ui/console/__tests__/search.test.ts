// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import type { Place } from '../../../utils/place-search.ts'

const searchPlaces = vi.fn<(q: string, signal: AbortSignal) => Promise<Place[]>>()
vi.mock('../../../utils/place-search.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../utils/place-search.ts')>()
  return { ...actual, searchPlaces: (q: string, s: AbortSignal) => searchPlaces(q, s) }
})
const goToSheet = vi.fn()
const goToPlace = vi.fn()
vi.mock('../../../map/navigate.ts', () => ({
  goToSheet: (...a: unknown[]) => goToSheet(...a),
  goToPlace: (...a: unknown[]) => goToPlace(...a),
}))
const loadRegion = vi.fn()
vi.mock('../../../map/region-manager.ts', () => ({
  loadRegion: (...a: unknown[]) => loadRegion(...a),
}))

import { store } from '../../../core/state.ts'
import { setupSearch } from '../search.ts'

const map = {} as maplibregl.Map
let input: HTMLInputElement
let results: HTMLElement

const titles = (): string[] => [...results.querySelectorAll('h3')].map((h) => h.textContent!)
const options = (): string[] =>
  [...results.querySelectorAll('[role=option]')].map((o) => o.textContent!)
const type = (value: string): void => {
  input.value = value
  input.dispatchEvent(new Event('input'))
}
const key = (k: string): void => {
  input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }))
}

const carhaix: Place = { label: 'Carhaix-Plouguer, 29', kind: 'commune', lng: -3.56, lat: 48.27 }

describe('setupSearch, sheet numbers without a map', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = '<input id="q"><div id="resultats" hidden></div>'
    input = document.getElementById('q') as HTMLInputElement
    results = document.getElementById('resultats')!
    searchPlaces.mockReset()
    searchPlaces.mockResolvedValue([])
    setupSearch(map, { searchInput: input, searchResults: results })
  })
  afterEach(() => vi.useRealTimers())

  it('says why 0001 lists nothing, now and after the places answer', async () => {
    type('0001')
    expect(results.textContent).toContain(
      'Feuille 0001 : pas de carte au 1/50 000 (en mer ou non publiée)'
    )
    expect(titles()).toContain('Feuilles au 1/50 000')
    await vi.advanceTimersByTimeAsync(400)
    expect(results.textContent).toContain('Feuille 0001 : pas de carte')
  })

  it('has no note for an existing sheet or a number out of range', () => {
    type('0119')
    expect(results.textContent).not.toContain('pas de carte')
    type('9999')
    expect(results.textContent).not.toContain('pas de carte')
  })
})

describe('setupSearch', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = '<input id="q"><div id="resultats" hidden></div>'
    input = document.getElementById('q') as HTMLInputElement
    results = document.getElementById('resultats')!
    for (const fn of [searchPlaces, goToSheet, goToPlace, loadRegion]) fn.mockReset()
    searchPlaces.mockResolvedValue([])
    store.setState({ tab: 'vue' })
    setupSearch(map, { searchInput: input, searchResults: results })
  })

  afterEach(() => vi.useRealTimers())

  describe('empty field', () => {
    it('lists the regions then the overseas territories on focus', () => {
      input.dispatchEvent(new Event('focus'))
      expect(titles()).toEqual(['Régions', 'Outre-mer'])
      expect(options()).toContain('France entière')
      expect(options()).toContain('Bretagne')
      expect(options()).toContain('Martinique')
      expect(results.hidden).toBe(false)
      expect(input.getAttribute('aria-expanded')).toBe('true')
    })

    it('loads the picked region and closes the list', () => {
      input.dispatchEvent(new Event('focus'))
      const bretagne = [...results.querySelectorAll<HTMLElement>('[role=option]')].find(
        (o) => o.textContent === 'Bretagne'
      )!
      bretagne.click()
      expect(loadRegion).toHaveBeenCalledWith(map, 'bretagne')
      expect(results.hidden).toBe(true)
      expect(input.getAttribute('aria-expanded')).toBe('false')
    })
  })

  describe('typing', () => {
    it('needs two characters', () => {
      type('c')
      expect(titles()).toEqual(['Régions', 'Outre-mer'])
    })

    it('shows matching sheets at once, before the places answer', () => {
      type('carhaix')
      expect(titles()).toEqual(['Feuilles au 1/50 000'])
      expect(options()[0]).toContain('Carhaix')
      expect(searchPlaces).not.toHaveBeenCalled()
    })

    it('asks the IGN after 220 ms and lists places before sheets', async () => {
      searchPlaces.mockResolvedValue([carhaix])
      type('carhaix')
      await vi.advanceTimersByTimeAsync(220)
      expect(searchPlaces).toHaveBeenCalledWith('carhaix', expect.any(AbortSignal))
      expect(titles()).toEqual(['Lieux', 'Feuilles au 1/50 000'])
      expect(options()[0]).toContain('Carhaix-Plouguer, 29')
    })

    it('ignores the answer of an outdated request', async () => {
      let resolveFirst: (p: Place[]) => void = () => {}
      searchPlaces.mockImplementationOnce(() => new Promise<Place[]>((r) => (resolveFirst = r)))
      type('carh')
      await vi.advanceTimersByTimeAsync(220)
      searchPlaces.mockResolvedValueOnce([{ ...carhaix, label: 'Nouveau lieu' }])
      type('carhaix')
      await vi.advanceTimersByTimeAsync(220)
      resolveFirst([{ ...carhaix, label: 'Ancien lieu' }])
      await vi.advanceTimersByTimeAsync(0)
      expect(options().join('|')).toContain('Nouveau lieu')
      expect(options().join('|')).not.toContain('Ancien lieu')
    })

    it('aborts the previous request when typing again', async () => {
      type('carh')
      await vi.advanceTimersByTimeAsync(220)
      const firstSignal = searchPlaces.mock.calls[0]![1]
      type('carhaix')
      expect(firstSignal.aborted).toBe(true)
    })

    it('keeps the sheets and shows no error when the IGN fails', async () => {
      searchPlaces.mockRejectedValue(new Error('network'))
      type('carhaix')
      await vi.advanceTimersByTimeAsync(300)
      expect(titles()).toEqual(['Feuilles au 1/50 000'])
      expect(results.textContent).not.toMatch(/erreur/i)
    })

    it('says when nothing matches', async () => {
      type('zzzzzz')
      await vi.advanceTimersByTimeAsync(300)
      expect(results.textContent).toBe('Aucun lieu ni feuille à ce nom.')
    })
  })

  describe('regions while typing', () => {
    it('finds a region by name, accents and case ignored, listed before sheets', () => {
      type('reunion')
      expect(titles()[0]).toBe('Régions')
      expect(options()[0]).toBe('La Réunion')
      type('ILE DE')
      expect(options()).toContain('Île-de-France')
    })

    it('finds overseas territories and Corsica, and says nothing for a lone letter', () => {
      type('corse')
      expect(options()).toContain('Corse')
      type('guade')
      expect(options()).toContain('Guadeloupe')
      type('c')
      expect(titles()).toEqual(['Régions', 'Outre-mer'])
    })

    it('loads the picked region', () => {
      type('bretagne')
      results.querySelector<HTMLElement>('[role=option]')!.click()
      expect(loadRegion).toHaveBeenCalledWith(map, 'bretagne')
    })

    it('reframes the region when it is already the current one', () => {
      store.setState({ regionId: 'bretagne' })
      const fitBounds = vi.fn()
      const m = { fitBounds } as unknown as maplibregl.Map
      document.body.innerHTML = '<input id="q2"><div id="r2" hidden></div>'
      const input2 = document.getElementById('q2') as HTMLInputElement
      const results2 = document.getElementById('r2')!
      setupSearch(m, { searchInput: input2, searchResults: results2 })
      input2.value = 'bretagne'
      input2.dispatchEvent(new Event('input'))
      results2.querySelector<HTMLElement>('[role=option]')!.click()
      expect(fitBounds).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ padding: 40 })
      )
      expect(loadRegion).not.toHaveBeenCalled()
    })
  })

  describe('picking', () => {
    it('frames a picked sheet and closes any open formation sheet', async () => {
      store.setState({ tab: 'fiche' })
      type('carhaix')
      results.querySelector<HTMLElement>('[role=option]')!.click()
      expect(goToSheet).toHaveBeenCalledWith(map, expect.objectContaining({ sheet: '0277' }))
      expect(store.getState().tab).toBe('vue')
    })

    it('stays closed when a slow IGN answer arrives after the pick', async () => {
      let resolvePlaces: (p: Place[]) => void = () => {}
      searchPlaces.mockImplementationOnce(() => new Promise<Place[]>((r) => (resolvePlaces = r)))
      type('carhaix')
      await vi.advanceTimersByTimeAsync(220)
      results.querySelector<HTMLElement>('[role=option]')!.click()
      resolvePlaces([carhaix])
      await vi.advanceTimersByTimeAsync(0)
      expect(results.hidden).toBe(true)
    })

    it('does not query the IGN once closed before the pause is over', async () => {
      type('carhaix')
      key('Escape')
      await vi.advanceTimersByTimeAsync(400)
      expect(searchPlaces).not.toHaveBeenCalled()
      expect(results.hidden).toBe(true)
    })

    it('flies to a picked place', async () => {
      searchPlaces.mockResolvedValue([carhaix])
      type('carhaix')
      await vi.advanceTimersByTimeAsync(220)
      results.querySelector<HTMLElement>('[role=option]')!.click()
      expect(goToPlace).toHaveBeenCalledWith(map, carhaix)
    })
  })

  describe('focus', () => {
    it('keeps the options out of the tab order: focus stays on the field (combobox pattern)', () => {
      input.dispatchEvent(new Event('focus'))
      const options = [...results.querySelectorAll('[role=option]')]
      expect(options.length).toBeGreaterThan(0)
      expect(options.every((o) => o.getAttribute('tabindex') === '-1')).toBe(true)
    })
  })

  describe('keyboard', () => {
    it('moves with the arrows, wrapping around, and tracks the active option', () => {
      input.dispatchEvent(new Event('focus'))
      key('ArrowDown')
      const first = results.querySelectorAll('[role=option]')[0]!
      expect(first.getAttribute('aria-selected')).toBe('true')
      expect(input.getAttribute('aria-activedescendant')).toBe(first.id)
      key('ArrowUp')
      const all = results.querySelectorAll('[role=option]')
      expect(all[all.length - 1]!.getAttribute('aria-selected')).toBe('true')
    })

    it('picks the first result with Enter when none is highlighted', () => {
      type('carhaix')
      key('Enter')
      expect(goToSheet).toHaveBeenCalledWith(map, expect.objectContaining({ sheet: '0277' }))
    })

    it('highlights an option without scrolling the page (scrollIntoView would move hidden containers)', () => {
      const scrollIntoView = vi.fn()
      HTMLElement.prototype.scrollIntoView = scrollIntoView
      input.dispatchEvent(new Event('focus'))
      key('ArrowDown')
      key('ArrowDown')
      expect(scrollIntoView).not.toHaveBeenCalled()
    })

    it('closes with Escape', () => {
      input.dispatchEvent(new Event('focus'))
      key('Escape')
      expect(results.hidden).toBe(true)
    })

    it('does nothing on Enter once the list was closed with Escape', () => {
      type('carhaix')
      key('Escape')
      key('Enter')
      expect(goToSheet).not.toHaveBeenCalled()
      expect(loadRegion).not.toHaveBeenCalled()
    })

    it('lets Escape through to close the drawer when the list is already closed', () => {
      key('Escape')
      const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
      input.dispatchEvent(e)
      expect(e.defaultPrevented).toBe(false)
    })
  })
})
