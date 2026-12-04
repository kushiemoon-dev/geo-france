// Rock type rendering: tileable 16x16 pattern images and outline colours.
import type * as maplibregl from 'maplibre-gl'
import { type RockType } from '../utils/rock-type.ts'

export const ROCK_TYPES: readonly RockType[] = [
  'plutonique',
  'metamorphique',
  'volcanique',
  'oceanique',
  'impact',
]

const SIZE = 16
const INK = [51, 51, 51, 180] as const

type Shape = (x: number, y: number) => boolean

const inRange = (v: number, lo: number, hi: number): boolean => v >= lo && v <= hi

// Five-pointed star, centre (8, 8), radii 5 and 2.2, one point up. A pixel is
// inked when its centre is inside (even-odd test on the ten vertices).
const STAR = Array.from({ length: 10 }, (_, k) => {
  const radius = k % 2 === 0 ? 5 : 2.2
  const angle = -Math.PI / 2 + (k * Math.PI) / 5
  return [8 + radius * Math.cos(angle), 8 + radius * Math.sin(angle)] as const
})

function inStar(px: number, py: number): boolean {
  let inside = false
  for (let i = 0, j = STAR.length - 1; i < STAR.length; j = i++) {
    const [xi, yi] = STAR[i]!
    const [xj, yj] = STAR[j]!
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

const SHAPES: Readonly<Record<RockType, Shape>> = {
  plutonique: (x, y) => (y === 8 && inRange(x, 5, 11)) || (x === 8 && inRange(y, 5, 11)),
  metamorphique: (x, y) => (y === 5 || y === 11) && (inRange(x, 1, 6) || inRange(x, 9, 14)),
  volcanique: (x, y) => [3, 4, 11, 12].includes(x) && [3, 4, 11, 12].includes(y),
  oceanique: (x, y) => (x - y + SIZE) % 8 === 0,
  impact: (x, y) => inStar(x + 0.5, y + 0.5),
}

export function makePatternImage(type: RockType): {
  width: number
  height: number
  data: Uint8Array
} {
  const shape = SHAPES[type]
  const data = new Uint8Array(SIZE * SIZE * 4)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (shape(x, y)) data.set(INK, (y * SIZE + x) * 4)
    }
  }
  return { width: SIZE, height: SIZE, data }
}

const imageName = (type: RockType): string => `rock-${type}`

export function ensureRockPatterns(map: maplibregl.Map): void {
  for (const type of ROCK_TYPES) {
    if (!map.hasImage(imageName(type))) map.addImage(imageName(type), makePatternImage(type))
  }
}

export function rockPatternExpression(): unknown[] {
  const expr: unknown[] = ['match', ['get', 'ROCK_TYPE']]
  for (const type of ROCK_TYPES) expr.push(type, imageName(type))
  expr.push('')
  return expr
}
