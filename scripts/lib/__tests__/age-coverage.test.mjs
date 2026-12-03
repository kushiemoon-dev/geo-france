import { test } from 'node:test'
import assert from 'node:assert/strict'
import { renderReport, tallyCouples } from '../age-coverage.mjs'

const features = [
  { NOTATION: 'c1c', DESCR: 'Craies (Crétacé supérieur-Cénomanien supérieur)' },
  { NOTATION: 'c1c', DESCR: 'Craies (Crétacé supérieur-Cénomanien supérieur)' },
  { NOTATION: 'Fz', DESCR: 'Alluvions récentes' },
  { NOTATION: 'zz9', DESCR: 'Formation sans date' },
]

test('sorts the couples by the source of their age and counts polygons', () => {
  const { descr, notation, none } = tallyCouples(features)
  assert.deepEqual(descr.map((c) => [c.notation, c.polygons]), [['c1c', 2]])
  assert.deepEqual(notation.map((c) => c.notation), ['Fz'])
  assert.deepEqual(none.map((c) => c.notation), ['zz9'])
})

test('renders a table row per region and lists the fallbacks', () => {
  const md = renderReport([{ slug: 'test-region', bySource: tallyCouples(features) }])
  assert.match(md, /\| test-region \| 1 \| 1 \| 1 \| 1 \| 1 \|/)
  assert.match(md, /- `zz9` : Formation sans date/)
})
