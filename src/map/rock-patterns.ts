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

export const ROCK_OUTLINE_COLORS: Readonly<Record<RockType, string>> = {
  impact: '#000000',
  oceanique: '#006400',
  volcanique: '#C00000',
  plutonique: '#7B1FA2',
  metamorphique: '#1565C0',
}

const SIZE = 16
const INK = [51, 51, 51, 180] as const

type Shape = (x: number, y: number) => boolean

const inRange = (v: number, lo: number, hi: number): boolean => v >= lo && v <= hi

const SHAPES: Readonly<Record<RockType, Shape>> = {
  plutonique: (x, y) => (y === 8 && inRange(x, 5, 11)) || (x === 8 && inRange(y, 5, 11)),
  metamorphique: (x, y) => (y === 5 || y === 11) && (inRange(x, 1, 6) || inRange(x, 9, 14)),
  volcanique: (x, y) => [3, 4, 11, 12].includes(x) && [3, 4, 11, 12].includes(y),
  oceanique: (x, y) => (x - y + SIZE) % 8 === 0,
  impact: (x, y) => inRange(x, 4, 11) && (x === y || x + y === SIZE - 1),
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
