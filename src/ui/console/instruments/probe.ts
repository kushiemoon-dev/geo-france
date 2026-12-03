import type * as maplibregl from 'maplibre-gl'
import { peekAt } from '../../../map/view-sampler.ts'
import { contrastText } from '../../../utils/contrast.ts'
import { formatMa } from '../../../utils/format.ts'
import { formatCoords } from '../../../utils/map-scale.ts'
import { h } from '../dom.ts'
import type { TileParts } from '../shell.ts'

const NEUTRAL_COLOR = '#b3b3b3'
const TOUCH_QUERY = '(pointer: coarse), (max-width: 620px)'

/** Under the cursor: code, name and age of the formation, coloured like the map. */
export function setupProbe(map: maplibregl.Map, tile: TileParts): void {
  const coords = h('span', {}, 'Survolez la carte')
  tile.title.replaceChildren('Sous le curseur ', coords)
  const code = h('p', { class: 'sonde-code' })
  const name = h('p', { class: 'sonde-nom' }, 'Rien sous le curseur')
  const meta = h('p', { class: 'sonde-meta' }, 'Survolez une formation, cliquez pour sa fiche.')
  const sonde = h('div', { class: 'sonde' }, code, name, meta)
  tile.body.replaceChildren(sonde)

  const render = (point: [number, number], lngLat?: { lng: number; lat: number }): void => {
    const peek = peekAt(map, point)
    if (lngLat) coords.textContent = formatCoords(lngLat.lng, lngLat.lat)
    const color = peek ? (peek.unit?.color ?? NEUTRAL_COLOR) : null
    sonde.style.setProperty('--c', color ?? 'transparent')
    sonde.style.setProperty('--t', color ? contrastText(color) : 'inherit')
    sonde.classList.toggle('active', peek !== null)
    code.textContent = peek?.notation ?? ''
    name.textContent = peek
      ? peek.name || peek.unit?.label || peek.notation
      : 'Rien sous le curseur'
    meta.textContent = peek
      ? peek.unit
        ? `${peek.unit.label}, ${formatMa(peek.unit.startMa, peek.unit.endMa)}`
        : 'Âge non renseigné'
      : 'Survolez une formation, cliquez pour sa fiche.'
  }

  if (matchMedia(TOUCH_QUERY).matches) {
    // No hover on a touch screen: read what sits under the centre of the map.
    map.getContainer().append(h('div', { class: 'mire', 'aria-hidden': 'true' }))
    map.on('move', () => {
      const centre = map.project(map.getCenter())
      const { lng, lat } = map.getCenter()
      render([centre.x, centre.y], { lng, lat })
    })
    return
  }

  let pending: { point: [number, number]; lngLat: { lng: number; lat: number } } | null = null
  map.on('mousemove', (e) => {
    const queued = pending !== null
    pending = { point: [e.point.x, e.point.y], lngLat: e.lngLat }
    if (queued) return
    requestAnimationFrame(() => {
      const next = pending
      pending = null
      if (next) render(next.point, next.lngLat)
    })
  })
}
