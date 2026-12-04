import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../../core/events.ts'
import type { ConsoleParts } from '../shell.ts'
import { setupAges } from './ages.ts'
import { setupFormations } from './formations.ts'
import { setupIsolationReset } from './isolation.ts'
import { setupPosition } from './position.ts'
import { setupProbe } from './probe.ts'
import { setupRocks } from './rocks.ts'
import { setupDips, setupFaults } from './structure.ts'

/** Wires the seven instruments; the tiles light up one after the other on the first measure. */
export function setupInstruments(
  map: maplibregl.Map,
  { pupitre, tiles }: Pick<ConsoleParts, 'pupitre' | 'tiles'>
): void {
  setupProbe(map, tiles.probe)
  setupAges(map, tiles.ages)
  setupDips(map, tiles.dips)
  setupFaults(map, tiles.faults)
  setupFormations(map, tiles.formations)
  setupRocks(map, tiles.rocks)
  setupPosition(map, tiles.position)
  setupIsolationReset(map)

  const light = (): void => {
    pupitre.classList.add('pret')
    bus.off('view:change', light)
  }
  bus.on('view:change', light)
}
