// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'

const loadRegion = vi.fn()
vi.mock('../../../map/region-manager.ts', () => ({
  loadRegion: (...a: unknown[]) => loadRegion(...a),
}))
vi.mock('../../../map/map-mode.ts', () => ({ setMapMode: vi.fn() }))
vi.mock('../../theme.ts', () => ({ getTheme: () => 'dark', toggleTheme: vi.fn() }))

import { setupTopbar } from '../topbar.ts'
import { bus } from '../../../core/events.ts'
import { store } from '../../../core/state.ts'
import { RASTER_NOTICE } from '../../../config/regions.ts'

const select = () => document.querySelector<HTMLSelectElement>('.topbar-region')!
const modeButtons = () =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('.geo-toggle-item'))

describe('setupTopbar region selector', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    loadRegion.mockClear()
    store.setState({ regionId: 'france', mode: 'national' })
    setupTopbar({} as never)
  })

  it('lists metropolitan regions then an Outre-mer group with the five territories', () => {
    const group = select().querySelector('optgroup')!
    expect(group.label).toBe('Outre-mer')
    expect(Array.from(group.querySelectorAll('option')).map((o) => o.value)).toEqual([
      'guadeloupe',
      'martinique',
      'guyane',
      'reunion',
      'mayotte',
    ])
    expect(select().querySelector(':scope > option[value="france"]')).not.toBeNull()
    expect(select().querySelector(':scope > option[value="bretagne"]')).not.toBeNull()
    expect(group.querySelector('option[value="bretagne"]')).toBeNull()
  })

  it('loads the chosen region on change', () => {
    select().value = 'martinique'
    select().dispatchEvent(new Event('change'))
    expect(loadRegion).toHaveBeenCalledWith(expect.anything(), 'martinique')
  })

  it('follows region:loaded, so ?region= shows the requested region', () => {
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(select().value).toBe('bretagne')
    bus.emit('region:loaded', { regionId: 'mayotte' })
    expect(select().value).toBe('mayotte')
  })

  it('disables the mode buttons with the notice on a raster region and restores them', () => {
    bus.emit('region:loaded', { regionId: 'martinique' })
    for (const b of modeButtons()) {
      expect(b.disabled).toBe(true)
      expect(b.title).toBe(RASTER_NOTICE)
    }
    bus.emit('region:loaded', { regionId: 'bretagne' })
    for (const b of modeButtons()) {
      expect(b.disabled).toBe(false)
      expect(b.title).toBe('')
    }
  })
})

describe('setupTopbar initial state', () => {
  it('applies the current raster region at mount', () => {
    document.body.innerHTML = ''
    store.setState({ regionId: 'guyane' })
    setupTopbar({} as never)
    expect(select().value).toBe('guyane')
    expect(modeButtons().every((b) => b.disabled)).toBe(true)
  })
})
