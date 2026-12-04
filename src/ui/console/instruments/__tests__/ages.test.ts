// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const isolate = vi.fn()
vi.mock('../../../../map/highlight.ts', () => ({ isolate: (...a: unknown[]) => isolate(...a) }))

import { store } from '../../../../core/state.ts'
import { bus } from '../../../../core/events.ts'
import { AGE_UNITS } from '../../../../utils/age-units.ts'
import type { ViewContent } from '../../../../utils/view-content.ts'
import type { TileParts } from '../../shell.ts'
import { setupAges } from '../ages.ts'

const unit = (key: string) => AGE_UNITS.find((u) => u.key === key)!
const view = (over: Partial<ViewContent> = {}): ViewContent => ({
  units: [
    { unit: unit('quaternaire'), share: 0.1 },
    { unit: unit('carbonifere'), share: 0.9 },
  ],
  undated: 0,
  rocks: [],
  formations: [],
  covered: 1,
  ...over,
})

const map = {} as maplibregl.Map
let tile: TileParts

const rows = (): HTMLElement[] => [...tile.body.querySelectorAll<HTMLElement>('.age')]

describe('ages instrument', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    isolate.mockClear()
    store.setState({ mode: 'national', regionId: 'bretagne', isolated: null })
    const root = document.createElement('div')
    const title = document.createElement('h2')
    const body = document.createElement('div')
    root.append(title, body)
    tile = { root, title, body }
    setupAges(map, tile)
  })

  it('says the shares are a percentage of the surface', () => {
    bus.emit('view:change', view())
    expect(tile.body.querySelector('.instrument-unite')!.textContent).toBe('en % de la surface')
  })

  it('titles the tile with the number of periods', () => {
    bus.emit('view:change', view())
    expect(tile.title.textContent).toBe('Âges dans la vue, 2 périodes')
    bus.emit('view:change', view({ units: [{ unit: unit('carbonifere'), share: 1 }] }))
    expect(tile.title.textContent).toBe('Âges dans la vue, 1 période')
  })

  it('lists one row per age unit with its share and colour', () => {
    bus.emit('view:change', view())
    expect(rows().map((r) => r.querySelector('.age-nom')!.textContent)).toEqual([
      'Quaternaire',
      'Carbonifère',
    ])
    expect(rows().map((r) => r.querySelector('.age-part')!.textContent)).toEqual(['10 %', '90 %'])
    expect(rows()[1]!.style.getPropertyValue('--c')).toBe(unit('carbonifere').color)
    expect(rows()[1]!.style.getPropertyValue('--l')).toBe('100.0%')
    expect(rows()[0]!.title).toMatch(/Quaternaire, .* Ma/)
  })

  it('shows "< 1 %" for a tiny share and an undated row when there is some', () => {
    bus.emit(
      'view:change',
      view({ units: [{ unit: unit('carbonifere'), share: 0.996 }], undated: 0.004 })
    )
    expect(rows()).toHaveLength(1)
    bus.emit(
      'view:change',
      view({ units: [{ unit: unit('carbonifere'), share: 0.9 }], undated: 0.1 })
    )
    expect(rows().map((r) => r.querySelector('.age-nom')!.textContent)).toEqual([
      'Carbonifère',
      'Non daté',
    ])
  })

  it('says so when nothing is in view', () => {
    bus.emit('view:change', view({ units: [], covered: 0 }))
    expect(tile.body.textContent).toBe('Aucune formation dans la vue.')
  })

  it('explains the missing measure in printed mode and on a raster territory', () => {
    store.setState({ mode: 'local' })
    bus.emit('view:change', view({ units: [], covered: 0 }))
    expect(tile.body.textContent).toContain('Feuilles imprimées')
    store.setState({ mode: 'national', regionId: 'martinique' })
    bus.emit('view:change', view({ units: [], covered: 0 }))
    expect(tile.body.textContent).toContain('pas de mesure possible')
  })

  it('previews an age alone on hover and restores on leave', () => {
    bus.emit('view:change', view())
    rows()[1]!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    expect(isolate).toHaveBeenLastCalledWith(map, { prop: 'AGE_UNIT', value: 'carbonifere' })
    tile.body.dispatchEvent(new MouseEvent('mouseleave'))
    expect(isolate).toHaveBeenLastCalledWith(map, null)
  })

  it('keeps keyboard focus on a row after clicking it and after the next measure', () => {
    document.body.append(tile.root)
    bus.emit('view:change', view())
    const button = rows()[1]!
    button.focus()
    button.click()
    expect(document.activeElement).toBe(button)
    bus.emit('view:change', view())
    expect(document.activeElement).toBe(rows()[1])
    expect(rows()[1]!.dataset.unit).toBe('carbonifere')
    tile.root.remove()
  })

  it('keeps an isolation on click and marks it pressed', () => {
    bus.emit('view:change', view())
    rows()[1]!.click()
    expect(store.getState().isolated).toEqual({ prop: 'AGE_UNIT', value: 'carbonifere' })
    expect(rows()[1]!.getAttribute('aria-pressed')).toBe('true')
    expect(rows()[0]!.getAttribute('aria-pressed')).toBe('false')
    expect(tile.body.querySelector('.ages')!.classList.contains('isole')).toBe(true)
    rows()[1]!.click()
    expect(store.getState().isolated).toBeNull()
    expect(rows()[1]!.getAttribute('aria-pressed')).toBe('false')
  })

  describe('nested periods', () => {
    const nested = view({
      units: [
        { unit: unit('holocene'), share: 0.1 },
        { unit: unit('pleistocene'), share: 0.2 },
        { unit: unit('quaternaire'), share: 0.05 },
        { unit: unit('miocene'), share: 0.1 },
      ],
      undated: 0.1,
    })

    it('counts periods, not sub-units', () => {
      bus.emit('view:change', nested)
      expect(tile.title.textContent).toBe('Âges dans la vue, 2 périodes')
    })

    it('lists sub-units under their period, with a "non précisé" line only where needed', () => {
      bus.emit('view:change', nested)
      const quat = tile.body.querySelector<HTMLElement>('[data-unit="quaternaire"]')!
      const subs = quat.parentElement!.querySelectorAll('.sous-ages [data-unit]')
      expect([...subs].map((b) => (b as HTMLElement).dataset.unit)).toEqual([
        'holocene',
        'pleistocene',
      ])
      expect(quat.parentElement!.querySelector('.sous-ages')!.textContent).toContain('non précisé')
      const neo = tile.body.querySelector<HTMLElement>('[data-unit="neogene"]')!
      expect(neo.parentElement!.querySelector('.sous-ages')!.textContent).not.toContain(
        'non précisé'
      )
    })

    it('writes a sub-unit without repeating its period name', () => {
      bus.emit(
        'view:change',
        view({
          units: [
            { unit: unit('jurassique-sup'), share: 0.2 },
            { unit: unit('jurassique-inf'), share: 0.1 },
            { unit: unit('holocene'), share: 0.1 },
          ],
        })
      )
      const name = (key: string): string =>
        tile.body.querySelector(`[data-unit="${key}"] .age-nom`)!.textContent!
      expect(name('jurassique')).toBe('Jurassique')
      expect(name('jurassique-sup')).toBe('sup.')
      expect(name('jurassique-inf')).toBe('inf.')
      expect(name('holocene')).toBe('Holocène')
    })

    it('makes "non précisé" and "Non daté" plain lines, not buttons', () => {
      bus.emit('view:change', nested)
      const plain = [...tile.body.querySelectorAll<HTMLElement>('.age')].filter(
        (el) => el.textContent!.includes('non précisé') || el.textContent!.includes('Non daté')
      )
      expect(plain).toHaveLength(2)
      expect(plain.every((el) => el.tagName === 'DIV')).toBe(true)
    })

    it('isolates the parent from its button, which covers its sub-units', () => {
      bus.emit('view:change', nested)
      tile.body.querySelector<HTMLElement>('[data-unit="quaternaire"]')!.click()
      expect(store.getState().isolated).toEqual({ prop: 'AGE_UNIT', value: 'quaternaire' })
    })

    it('follows an isolation changed elsewhere', () => {
      bus.emit('view:change', nested)
      bus.emit('isolation:change', { isolated: null })
      store.setState({ isolated: { prop: 'AGE_UNIT', value: 'miocene' } })
      bus.emit('isolation:change', { isolated: store.getState().isolated })
      expect(tile.body.querySelector('[data-unit="miocene"]')!.getAttribute('aria-pressed')).toBe(
        'true'
      )
    })
  })
})
