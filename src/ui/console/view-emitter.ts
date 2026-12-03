import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../core/events.ts'
import { debounce } from '../../utils/debounce.ts'
import { sampleView } from '../../map/view-sampler.ts'

const MEASURE_DELAY_MS = 180

/**
 * The single place that measures the view. Instruments listen to `view:change`
 * and never query the map for the view themselves. Returns a function that
 * stops the bus subscriptions.
 */
export function startViewEmitter(map: maplibregl.Map): () => void {
  const measure = debounce(() => bus.emit('view:change', sampleView(map)), MEASURE_DELAY_MS)

  map.on('moveend', measure)
  // Symbols (dips) only become queryable once placed, after the tiles have drawn.
  map.on('idle', measure)
  map.on('sourcedata', (e) => {
    if (e.isSourceLoaded && e.sourceId?.startsWith('geology-')) measure()
  })
  bus.on('region:loaded', measure)
  bus.on('mode:change', measure)
  measure()

  return () => {
    measure.cancel()
    bus.off('region:loaded', measure)
    bus.off('mode:change', measure)
  }
}
