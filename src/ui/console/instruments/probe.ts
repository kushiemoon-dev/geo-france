import type * as maplibregl from 'maplibre-gl'
import { activeRegionIds, isVectorMode } from '../../../map/active-layers.ts'
import { peekAt } from '../../../map/view-sampler.ts'
import { SHEETS } from '../../../config/notices.ts'
import { isCovered } from '../../../utils/sheet-at-point.ts'
import { contrastText } from '../../../utils/contrast.ts'
import { formatMa } from '../../../utils/format.ts'
import { formatCoords } from '../../../utils/map-scale.ts'
import { h } from '../dom.ts'
import type { TileParts } from '../shell.ts'

const NEUTRAL_COLOR = '#b3b3b3'
const OUTSIDE = 'Hors de la zone couverte'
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
  // The same reading in a corner of the map, for when the panel is closed.
  const miniCoords = h('span', { class: 'sonde-mini-coords' })
  const miniCode = h('span', { class: 'sonde-mini-code' })
  const miniName = h('span', { class: 'sonde-mini-nom' })
  const mini = h(
    'div',
    { class: 'sonde-mini', 'aria-hidden': 'true', hidden: true },
    miniCoords,
    miniCode,
    miniName
  )
  map.getContainer().append(mini)

  const render = (point: [number, number], lngLat?: { lng: number; lat: number }): void => {
    const peek = peekAt(map, point)
    if (lngLat) coords.textContent = formatCoords(lngLat.lng, lngLat.lat)
    const color = peek ? (peek.unit?.color ?? NEUTRAL_COLOR) : null
    sonde.style.setProperty('--c', color ?? 'transparent')
    sonde.style.setProperty('--t', color ? contrastText(color) : 'inherit')
    sonde.classList.toggle('active', peek !== null)
    const regions = activeRegionIds()
    // A raster territory has no vector regions: it keeps the plain wording.
    const outside =
      !peek &&
      lngLat !== undefined &&
      isVectorMode() &&
      regions.length > 0 &&
      !isCovered(SHEETS, lngLat.lng, lngLat.lat, regions)
    code.textContent = peek?.notation ?? ''
    name.textContent = peek
      ? peek.name || peek.unit?.label || peek.notation
      : outside
        ? OUTSIDE
        : 'Rien sous le curseur'
    meta.textContent = peek
      ? peek.unit
        ? `${peek.unit.label}, ${formatMa(peek.unit.startMa, peek.unit.endMa)}`
        : 'Âge non renseigné'
      : outside
        ? ''
        : 'Survolez une formation, cliquez pour sa fiche.'
    if (lngLat) mini.hidden = false
    miniCoords.textContent = coords.textContent
    miniCode.textContent = code.textContent
    miniName.textContent = name.textContent
    mini.style.setProperty('--c', color ?? 'transparent')
    mini.style.setProperty('--t', color ? contrastText(color) : 'inherit')
    mini.classList.toggle('active', peek !== null)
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
