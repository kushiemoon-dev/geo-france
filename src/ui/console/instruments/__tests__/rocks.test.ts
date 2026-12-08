// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const isolate = vi.fn()
vi.mock('../../../../map/highlight.ts', () => ({ isolate: (...a: unknown[]) => isolate(...a) }))

import { store } from '../../../../core/state.ts'
import { bus } from '../../../../core/events.ts'
import type { ViewContent } from '../../../../utils/view-content.ts'
import type { TileParts } from '../../shell.ts'
import { setupRocks } from '../rocks.ts'

const view = (rocks: ViewContent['rocks']): ViewContent => ({
  units: [],
  undated: 0,
  rocks,
  undatedRocks: [],
  formations: [],
  covered: rocks.length ? 1 : 0,
})

const map = {} as maplibregl.Map
let tile: TileParts

describe('rocks instrument', () => {
  beforeEach(() => {
    store.setState({ mode: 'national', regionId: 'bretagne' })
    const root = document.createElement('div')
    tile = { root, title: document.createElement('h2'), body: document.createElement('div') }
    root.append(tile.title, tile.body)
    isolate.mockClear()
    store.setState({ isolated: null })
    setupRocks(map, tile)
  })

  it('lists the rock types present with a bar and their share', () => {
    bus.emit(
      'view:change',
      view([
        { key: 'sedimentaire', label: 'Sédimentaire', share: 0.8 },
        { key: 'plutonique', label: 'Plutonique', share: 0.2 },
      ])
    )
    const rows = [...tile.body.querySelectorAll<HTMLElement>('.roche')]
    expect(rows.map((r) => r.querySelector('.roche-nom')!.textContent)).toEqual([
      'Sédimentaire',
      'Plutonique',
    ])
    expect(rows.map((r) => r.querySelector('.roche-part')!.textContent)).toEqual(['80 %', '20 %'])
    expect(rows[0]!.style.getPropertyValue('--l')).toBe('100.0%')
    expect(rows[1]!.style.getPropertyValue('--l')).toBe('25.0%')
    expect(rows[1]!.dataset.motif).toBe('plutonique')
  })

  it('says the shares are a percentage of the surface', () => {
    bus.emit('view:change', view([{ key: 'plutonique', label: 'Plutonique', share: 1 }]))
    expect(tile.body.querySelector('.instrument-unite')!.textContent).toBe('en % de la surface')
  })

  it('always explains the map patterns', () => {
    bus.emit('view:change', view([]))
    const legend = tile.body.querySelector('.motifs')!.textContent!
    expect(legend).toContain('Plutonique : croix')
    expect(legend).toContain('Métamorphique : tirets')
    expect(legend).toContain('Volcanique : points')
    expect(legend).toContain('Océanique : hachures')
    expect(legend).toContain('Impact : étoiles')
  })

  it('shows the note instead of bars when the view cannot be measured', () => {
    store.setState({ mode: 'local' })
    bus.emit('view:change', view([]))
    expect(tile.body.querySelector('.roches')).toBeNull()
    expect(tile.body.querySelector('.instrument-note')!.textContent).toContain('Feuilles imprimées')
    expect(tile.body.querySelector('.motifs')).not.toBeNull()
  })

  describe('isolation', () => {
    const mixed = view([
      { key: 'sedimentaire', label: 'Sédimentaire', share: 0.5 },
      { key: 'non-classe', label: 'Non classé', share: 0.3 },
      { key: 'plutonique', label: 'Plutonique', share: 0.2 },
    ])

    it('makes the types with a pattern buttons, not Sédimentaire or Non classé', () => {
      bus.emit('view:change', mixed)
      const buttons = [...tile.body.querySelectorAll<HTMLElement>('button[data-rock]')]
      expect(buttons.map((b) => b.dataset.rock)).toEqual(['plutonique'])
      expect(tile.body.textContent).toContain('Sédimentaire')
      expect(tile.body.textContent).toContain('Non classé')
    })

    it('previews on hover and keeps on click', () => {
      bus.emit('view:change', mixed)
      const button = tile.body.querySelector<HTMLElement>('button[data-rock]')!
      button.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
      expect(isolate).toHaveBeenCalledWith(map, { prop: 'ROCK_TYPE', value: 'plutonique' })
      button.click()
      expect(store.getState().isolated).toEqual({ prop: 'ROCK_TYPE', value: 'plutonique' })
      expect(button.getAttribute('aria-pressed')).toBe('true')
      button.click()
      expect(store.getState().isolated).toBeNull()
    })

    it('follows an isolation changed elsewhere', () => {
      bus.emit('view:change', mixed)
      store.setState({ isolated: { prop: 'ROCK_TYPE', value: 'plutonique' } })
      bus.emit('isolation:change', { isolated: store.getState().isolated })
      expect(tile.body.querySelector('[data-rock]')!.getAttribute('aria-pressed')).toBe('true')
    })
  })
})
