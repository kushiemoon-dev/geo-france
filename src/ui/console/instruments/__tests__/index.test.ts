// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest'
import type * as maplibregl from 'maplibre-gl'

const { calls, stub } = vi.hoisted(() => {
  const calls: string[] = []
  return { calls, stub: (name: string) => () => void calls.push(name) }
})
vi.mock('../probe.ts', () => ({ setupProbe: stub('probe') }))
vi.mock('../ages.ts', () => ({ setupAges: stub('ages') }))
vi.mock('../structure.ts', () => ({ setupDips: stub('dips'), setupFaults: stub('faults') }))
vi.mock('../formations.ts', () => ({ setupFormations: stub('formations') }))
vi.mock('../rocks.ts', () => ({ setupRocks: stub('rocks') }))
vi.mock('../position.ts', () => ({ setupPosition: stub('position') }))
vi.mock('../isolation.ts', () => ({ setupIsolationReset: stub('reset') }))

import { bus } from '../../../../core/events.ts'
import { TILE_IDS, type ConsoleParts } from '../../shell.ts'
import { setupInstruments } from '../index.ts'

describe('setupInstruments', () => {
  it('wires every instrument and lights the panel on the first measure only', () => {
    const pupitre = document.createElement('section')
    const tiles = Object.fromEntries(TILE_IDS.map((id) => [id, {}])) as ConsoleParts['tiles']
    setupInstruments({} as maplibregl.Map, { pupitre, tiles })
    expect(calls).toEqual([
      'probe',
      'ages',
      'dips',
      'faults',
      'formations',
      'rocks',
      'position',
      'reset',
    ])
    expect(pupitre.classList.contains('pret')).toBe(false)
    bus.emit('view:change', {
      units: [],
      undated: 0,
      rocks: [],
      undatedRocks: [],
      formations: [],
      covered: 0,
    })
    expect(pupitre.classList.contains('pret')).toBe(true)
  })
})
