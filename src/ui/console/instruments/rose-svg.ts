import { petalPath, polarPoint } from '../../../utils/rose.ts'

const NS = 'http://www.w3.org/2000/svg'
const RADIUS = 96
const MAX_PETAL_RADIUS = 80
const PETALS = 36

function svgEl(tag: string, attrs: Record<string, string | number> = {}): SVGElement {
  const el = document.createElementNS(NS, tag)
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value))
  return el
}

function tick(index: number): SVGElement {
  const length = index % 18 === 0 ? 10 : index % 2 === 0 ? 6 : 3
  const [x1, y1] = polarPoint(index * 5, RADIUS)
  const [x2, y2] = polarPoint(index * 5, RADIUS - length)
  return svgEl('line', {
    class: 'tic',
    x1: x1.toFixed(1),
    y1: y1.toFixed(1),
    x2: x2.toFixed(1),
    y2: y2.toFixed(1),
  })
}

function setPetal(petal: Element, radius: number, index: number): void {
  const d = petalPath(index, radius)
  petal.setAttribute('d', d)
  // The CSS d property animates between two paths; the attribute is the fallback.
  ;(petal as SVGElement).style.setProperty('d', `path('${d}')`)
}

/** A compass dial: bezel, 72 ticks, two rings, two axes, 36 petals (flat), N E S O. */
export function createRose(label: string): SVGSVGElement {
  const svg = svgEl('svg', {
    viewBox: '-120 -120 240 240',
    role: 'img',
    'aria-label': label,
  }) as SVGSVGElement
  svg.append(svgEl('circle', { class: 'lunette', r: RADIUS }))
  svg.append(...Array.from({ length: 72 }, (_, i) => tick(i)))
  svg.append(
    svgEl('circle', { class: 'grille', r: 40 }),
    svgEl('circle', { class: 'grille', r: 80 })
  )
  svg.append(
    svgEl('line', { class: 'axe', x1: -80, x2: 80 }),
    svgEl('line', { class: 'axe', y1: -80, y2: 80 })
  )
  for (let k = 0; k < PETALS; k++) {
    const petal = svgEl('path', { class: 'petale' })
    setPetal(petal, 0, k)
    svg.append(petal)
  }
  svg.append(svgEl('circle', { class: 'moyeu', r: 3 }))
  const labels: [string, Record<string, number>][] = [
    ['N', { y: -108 }],
    ['E', { x: 109 }],
    ['S', { y: 109 }],
    ['O', { x: -109 }],
  ]
  for (const [text, pos] of labels) {
    const t = svgEl('text', pos)
    t.textContent = text
    t.setAttribute('aria-hidden', 'true')
    svg.append(t)
  }
  return svg
}

/** Sizes each petal against the largest value. */
export function drawRose(svg: SVGSVGElement, values: readonly number[]): void {
  const max = Math.max(...values, 1e-9)
  svg
    .querySelectorAll('.petale')
    .forEach((petal, k) => setPetal(petal, (MAX_PETAL_RADIUS * (values[k] ?? 0)) / max, k))
}
