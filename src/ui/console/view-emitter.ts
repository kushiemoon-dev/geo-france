import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { debounce } from '../../utils/debounce.ts'
import { sampleView } from '../../map/view-sampler.ts'

const MEASURE_DELAY_MS = 180

/**
 * The single place that measures the view. Instruments listen to `view:change`
 * and never query the map for the view themselves. Returns a function that
 * stops the map and bus subscriptions.
 */
export function startViewEmitter(map: maplibregl.Map): () => void {
  // Something changed that the next idle must measure again (symbols are only
  // queryable once placed). Repaints alone, such as hovering an age, do not count.
  let changed = true
  // A closed panel has no listener: no measure, and the next opening measures again.
  // One measure at a time: a move or a new measure cancels the one under way.
  let running: AbortController | null = null
  const cancel = (): void => running?.abort()
  const measure = debounce(async () => {
    cancel()
    if (!store.getState().pupitreOpen) {
      changed = true
      return
    }
    const controller = new AbortController()
    running = controller
    const view = await sampleView(map, controller.signal)
    if (view && !controller.signal.aborted) bus.emit('view:change', view)
  }, MEASURE_DELAY_MS)

  const touch = (): void => {
    changed = true
    measure()
  }
  const onSourceData = (e: maplibregl.MapSourceDataEvent): void => {
    if (e.isSourceLoaded && e.sourceId?.startsWith('geology-')) touch()
  }
  const onIdle = (): void => {
    if (!changed) return
    changed = false
    measure()
  }

  map.on('movestart', cancel)
  map.on('moveend', touch)
  map.on('sourcedata', onSourceData)
  map.on('idle', onIdle)
  bus.on('region:loaded', touch)
  bus.on('mode:change', touch)
  const onPupitre = ({ open }: { open: boolean }): void => {
    if (open) touch()
  }
  bus.on('pupitre:change', onPupitre)
  measure()

  return () => {
    measure.cancel()
    cancel()
    map.off('movestart', cancel)
    map.off('moveend', touch)
    map.off('sourcedata', onSourceData)
    map.off('idle', onIdle)
    bus.off('region:loaded', touch)
    bus.off('mode:change', touch)
    bus.off('pupitre:change', onPupitre)
  }
}
