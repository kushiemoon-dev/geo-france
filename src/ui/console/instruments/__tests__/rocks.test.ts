// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest'
import { store } from '../../../../core/state.ts'
import { bus } from '../../../../core/events.ts'
import type { ViewContent } from '../../../../utils/view-content.ts'
import type { TileParts } from '../../shell.ts'
import { setupRocks } from '../rocks.ts'

const view = (rocks: ViewContent['rocks']): ViewContent => ({
  units: [],
  undated: 0,
  rocks,
  formations: [],
  covered: rocks.length ? 1 : 0,
})

let tile: TileParts

describe('rocks instrument', () => {
  beforeEach(() => {
    store.setState({ mode: 'national', regionId: 'bretagne' })
    const root = document.createElement('div')
    tile = { root, title: document.createElement('h2'), body: document.createElement('div') }
    root.append(tile.title, tile.body)
    setupRocks(tile)
  })

  it('lists the rock types present with a bar and their share', () => {
    bus.emit(
      'view:change',
      view([
        { key: '', label: 'Sédimentaire ou non classé', share: 0.8 },
        { key: 'plutonique', label: 'Plutonique', share: 0.2 },
      ])
    )
    const rows = [...tile.body.querySelectorAll<HTMLElement>('.roche')]
    expect(rows.map((r) => r.querySelector('.roche-nom')!.textContent)).toEqual([
      'Sédimentaire ou non classé',
      'Plutonique',
    ])
    expect(rows.map((r) => r.querySelector('.roche-part')!.textContent)).toEqual(['80 %', '20 %'])
    expect(rows[0]!.style.getPropertyValue('--l')).toBe('100.0%')
    expect(rows[1]!.style.getPropertyValue('--l')).toBe('25.0%')
    expect(rows[1]!.dataset.motif).toBe('plutonique')
  })

  it('always explains the map patterns', () => {
    bus.emit('view:change', view([]))
    const legend = tile.body.querySelector('.motifs')!.textContent!
    expect(legend).toContain('Plutonique : croix')
    expect(legend).toContain('Métamorphique : tirets')
    expect(legend).toContain('Volcanique : points')
    expect(legend).toContain('Océanique : hachures')
    expect(legend).toContain('Impact : x')
  })

  it('shows the note instead of bars when the view cannot be measured', () => {
    store.setState({ mode: 'local' })
    bus.emit('view:change', view([]))
    expect(tile.body.querySelector('.roches')).toBeNull()
    expect(tile.body.querySelector('.instrument-note')!.textContent).toContain('Feuilles imprimées')
    expect(tile.body.querySelector('.motifs')).not.toBeNull()
  })
})
