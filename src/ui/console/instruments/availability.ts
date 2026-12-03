import { store } from '../../../core/state.ts'
import { isRasterRegion } from '../../../config/regions.ts'

/** Why the view cannot be measured right now, or null when it can. */
export function unavailableNote(): string | null {
  const { mode, regionId } = store.getState()
  if (isRasterRegion(regionId)) {
    return 'Carte BRGM en image : pas de mesure possible sur ce territoire.'
  }
  if (mode === 'local') {
    return 'Feuilles imprimées : revenez à la carte interactive pour mesurer la vue.'
  }
  return null
}
