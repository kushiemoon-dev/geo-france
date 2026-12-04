import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../../core/events.ts'
import { STRUCT_DETAIL_MIN_ZOOM } from '../../../map/styles.ts'
import { dipsInView, faultLinesInView } from '../../../map/view-sampler.ts'
import { dipBins, dominantBin, faultBins, median } from '../../../utils/rose.ts'
import { h } from '../dom.ts'
import type { TileParts } from '../shell.ts'
import { createRose, drawRose } from './rose-svg.ts'
import { tweenNumber } from './tween.ts'

const count = (n: number): string => Math.round(n).toLocaleString('fr-FR')
const degrees = (n: number): string => `${Math.round(n)}°`
const northDegrees = (n: number): string => `N ${Math.round(n)}°`

interface Figures {
  svg: SVGSVGElement
  dd: Record<string, HTMLElement>
}

/** A rose with a list of labelled figures (the labels are the keys). */
function mountFigures(tile: TileParts, roseLabel: string, labels: string[]): Figures {
  const svg = createRose(roseLabel)
  const dd: Record<string, HTMLElement> = {}
  const rows = labels.map((label) => {
    dd[label] = h('dd', {}, 'n. d.')
    return h('div', {}, h('dt', {}, label), dd[label])
  })
  tile.body.replaceChildren(
    h('div', { class: 'cadran mesure' }, svg),
    h('dl', { class: 'chiffres mesure' }, ...rows)
  )
  return { svg, dd }
}

/**
 * Below the detail zoom the figures are not reliable (or not in the tiles): hide them
 * and invite to zoom. Returns the check to run at the start of each measure.
 */
function gateByZoom(map: maplibregl.Map, tile: TileParts, message: string): () => boolean {
  const note = h('p', { class: 'instrument-note zoomez-note', hidden: true }, message)
  tile.body.append(note)
  return () => {
    const tooFar = map.getZoom() < STRUCT_DETAIL_MIN_ZOOM
    for (const part of [...tile.body.children]) {
      if (part !== note) (part as HTMLElement).hidden = tooFar
    }
    note.hidden = !tooFar
    if (tooFar) tile.root.classList.remove('sans-mesure')
    return tooFar
  }
}

/** Measured dips in view: rose of directions, count, median dip, dominant direction. */
export function setupDips(map: maplibregl.Map, tile: TileParts): void {
  const { svg, dd } = mountFigures(tile, 'Rosace des sens de pendage', [
    'Mesures',
    'Pendage médian',
    'Sens dominant',
  ])
  const tooFar = gateByZoom(map, tile, 'Zoomez pour afficher les pendages')
  bus.on('view:change', () => {
    if (tooFar()) return
    const dips = dipsInView(map)
    const bins = dipBins(dips)
    const dominant = dominantBin(bins)
    drawRose(svg, bins)
    tweenNumber(dd['Mesures']!, dips.length, count)
    tweenNumber(dd['Pendage médian']!, median(dips.map((d) => d.pendage)), degrees)
    tweenNumber(dd['Sens dominant']!, dominant < 0 ? null : dominant * 10 + 5, degrees)
    tile.root.classList.toggle('sans-mesure', dips.length === 0)
  })
}

/** Faults and contacts in view: rose of directions weighted by length, count, dominant direction. */
export function setupFaults(map: maplibregl.Map, tile: TileParts): void {
  const { svg, dd } = mountFigures(tile, 'Rosace des directions de failles', [
    'Tronçons',
    'Direction dominante',
  ])
  // Under zoom 7 the tiles quantise coordinates: the direction read there is wrong (N 5 deg).
  const tooFar = gateByZoom(map, tile, 'Zoomez pour une direction fiable des failles')
  bus.on('view:change', () => {
    if (tooFar()) return
    const lines = faultLinesInView(map)
    const bins = faultBins(lines)
    const dominant = dominantBin(bins)
    // Directions are modulo 180: mirror the 18 bins to fill the 360 degree dial.
    drawRose(svg, [...bins, ...bins])
    tweenNumber(dd['Tronçons']!, lines.length, count)
    tweenNumber(dd['Direction dominante']!, dominant < 0 ? null : dominant * 10 + 5, northDegrees)
    tile.root.classList.toggle('sans-mesure', lines.length === 0)
  })
}
