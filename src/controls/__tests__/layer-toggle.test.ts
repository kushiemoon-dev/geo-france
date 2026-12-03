// @vitest-environment happy-dom
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { setupLayerToggle } from '../layer-toggle.ts'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'

const panel = () => document.querySelector<HTMLElement>('.layer-toggle-panel')!

describe('setupLayerToggle', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    store.setState({ mode: 'national', regionId: 'france' })
  })
  afterEach(() => {
    store.setState({ mode: 'national', regionId: 'france' })
  })

  it('is shown in national mode on a vector region', () => {
    setupLayerToggle({} as never)
    expect(panel().style.display).toBe('block')
  })

  it('is hidden in local mode and back in national mode', () => {
    setupLayerToggle({} as never)
    store.setState({ mode: 'local' })
    bus.emit('mode:change', { mode: 'local' })
    expect(panel().style.display).toBe('none')
    store.setState({ mode: 'national' })
    bus.emit('mode:change', { mode: 'national' })
    expect(panel().style.display).toBe('block')
  })

  it('is hidden on a raster territory and restored on a vector region', () => {
    setupLayerToggle({} as never)
    store.setState({ regionId: 'martinique' })
    bus.emit('region:loaded', { regionId: 'martinique' })
    expect(panel().style.display).toBe('none')
    store.setState({ regionId: 'bretagne' })
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(panel().style.display).toBe('block')
  })

  it('is hidden at mount when the raster territory is already current', () => {
    store.setState({ regionId: 'mayotte' })
    setupLayerToggle({} as never)
    expect(panel().style.display).toBe('none')
  })

  it('stays hidden in local mode after returning to a vector region', () => {
    setupLayerToggle({} as never)
    store.setState({ mode: 'local', regionId: 'bretagne' })
    bus.emit('mode:change', { mode: 'local' })
    bus.emit('region:loaded', { regionId: 'bretagne' })
    expect(panel().style.display).toBe('none')
  })
})
