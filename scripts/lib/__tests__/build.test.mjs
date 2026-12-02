import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildSheetEntries } from '../build.mjs'

const member = (numero, nom, posList) => `
  <wfs:member><ms:SCAN_F_GEOL50_CATALOG>
    <ms:msGeometry><gml:Polygon><gml:exterior><gml:LinearRing>
      <gml:posList srsDimension="2">${posList}</gml:posList>
    </gml:LinearRing></gml:exterior></gml:Polygon></ms:msGeometry>
    <ms:numero>${numero}</ms:numero><ms:nom>${nom}</ms:nom>
  </ms:SCAN_F_GEOL50_CATALOG></wfs:member>`

const RING = '47.0 -3.0 47.0 -2.0 48.0 -2.0 48.0 -3.0 47.0 -3.0'
// Deliberately unsorted: 0479 before 0132, 0001 last.
const catalogueGml = `<wfs:FeatureCollection>${[
  member('479', 'ST-NAZAIRE', RING),
  member('132', 'REIMS', RING),
  member('1', 'MER DU NORD', RING),
  member('900', 'AUTRE', RING),
].join('')}</wfs:FeatureCollection>`

const fractionsCsv = [
  'sheet,region,fraction',
  '0001,france,0.000000',
  '0132,france,1.000000',
  '0132,grand-est,1.000000',
  '0479,bretagne,0.400000',
  '0479,pays-de-la-loire,0.600000',
  '0479,france,1.000000',
  '0900,france,0.500000',
  '',
].join('\n')

const fixes = { bySheet: {}, words: {}, truncated: ['0479'] }
const legacy = [
  { sheet: '0132', name: 'REIMS', region: 'grand-est' },
  { sheet: '0479', name: 'ST-NAZAIRE', region: 'pays-de-la-loire' },
]
const run = (over = {}) => buildSheetEntries({ catalogueGml, fractionsCsv, fixes, legacy, ...over })

test('entries are sorted by sheet and carry exactly the documented fields', () => {
  const { entries } = run()
  assert.deepEqual(entries.map((e) => e.sheet), ['0001', '0132', '0479', '0900'])
  assert.deepEqual(Object.keys(entries[1]), ['sheet', 'name', 'brgmName', 'url', 'regions', 'bbox'])
  assert.equal(entries[1].url, 'http://ficheinfoterre.brgm.fr/Notices/0132N.pdf')
  assert.equal(entries[1].name, 'Reims')
  assert.equal(entries[1].brgmName, 'REIMS')
  assert.deepEqual(entries[1].bbox, [-3, 47, -2, 48])
})

test('regions come from the fractions, empty when none', () => {
  const byId = Object.fromEntries(run().entries.map((e) => [e.sheet, e.regions]))
  assert.deepEqual(byId['0132'], ['grand-est'])
  assert.deepEqual(byId['0479'], ['bretagne', 'pays-de-la-loire'])
  assert.deepEqual(byId['0001'], [])
  assert.deepEqual(byId['0900'], [])
})

test('a sheet absent from the CSV is an orphan, not an error', () => {
  const csv = 'sheet,region,fraction\n0132,grand-est,1.000000\n'
  const { entries, report } = run({ fractionsCsv: csv })
  assert.deepEqual(entries.find((e) => e.sheet === '0479').regions, [])
  assert.match(report, /mer ou étranger/)
})

test('report lists orphans with the reason derived from the france fraction', () => {
  const { report } = run()
  assert.match(report, /\| 0001 \| .* \| mer ou étranger/)
  assert.match(report, /\| 0900 \| .* \| terre française sans donnée BD Charm-50/)
  assert.match(report, /\| 0479 \| Saint-Nazaire \| ST-NAZAIRE \|/)
})

test('output is deterministic', () => {
  assert.deepEqual(run(), run())
})

test('a CSV row for a sheet missing from the catalogue throws', () => {
  const csv = fractionsCsv + '9999,bretagne,0.5\n'
  assert.throws(() => run({ fractionsCsv: csv }), /9999/)
})

test('truncated sheet unknown to the catalogue throws', () => {
  assert.throws(() => run({ fixes: { ...fixes, truncated: ['4242'] } }), /4242/)
})

test('a CSV region that is neither a slug nor france throws', () => {
  const csv = fractionsCsv + '0132,bretagn,0.5\n'
  assert.throws(() => run({ fractionsCsv: csv }), /bretagn/)
})
