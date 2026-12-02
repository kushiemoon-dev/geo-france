import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fractionSql } from '../regions.mjs'
import { assertConvertClean, convertEnv, findConvertWarnings, ogrCommands, parseFractionOutput, computeRows } from '../compute.mjs'

test('convertEnv restricts convert.sh to S_FGEOL without tiles', () => {
  const env = convertEnv({ PATH: '/bin', ONLY_LAYERS: 'x' })
  assert.equal(env.SKIP_TILES, '1')
  assert.equal(env.ONLY_LAYERS, 'S_FGEOL')
  assert.equal(env.PATH, '/bin')
})

test('ogrCommands builds the three ogr2ogr invocations', () => {
  const c = ogrCommands({ layer: 'S_FGEOL', source: 'm.geojson', gpkg: 'f.gpkg', sheets: 's.geojson' })
  assert.deepEqual(c.load, ['-f', 'GPKG', '-makevalid', '-nln', 'S_FGEOL', 'f.gpkg', 'm.geojson'])
  assert.deepEqual(c.sheets, ['-f', 'GPKG', '-update', '-nln', 'sheets', 'f.gpkg', 's.geojson'])
  assert.deepEqual(c.query, ['-f', 'CSV', '/vsistdout/', 'f.gpkg', '-dialect', 'SQLite', '-sql', fractionSql('S_FGEOL')])
})

test('ogrCommands uses the land layer for france', () => {
  const c = ogrCommands({ layer: 'land', source: 'b.geojson', gpkg: 'f.gpkg', sheets: 's.geojson' })
  assert.ok(c.query.at(-1).includes('rtree_land_geom'))
  assert.ok(c.query.at(-1).includes('JOIN land f'))
})

test('parseFractionOutput handles quoted sheet ids and the header', () => {
  const rows = parseFractionOutput('sheet,fraction\n"0001",0.75\n"0132",1\n', 'corse')
  assert.deepEqual(rows, [
    { sheet: '0001', region: 'corse', fraction: 0.75 },
    { sheet: '0132', region: 'corse', fraction: 1 },
  ])
})

test('parseFractionOutput accepts an empty result', () => {
  assert.deepEqual(parseFractionOutput('sheet,fraction\n', 'corse'), [])
})

test('parseFractionOutput rejects a bad header, bad line or bad number', () => {
  assert.throws(() => parseFractionOutput('a,b\n', 'corse'), /en-tete/)
  assert.throws(() => parseFractionOutput('sheet,fraction\n"0001"\n', 'corse'), /ligne/)
  assert.throws(() => parseFractionOutput('sheet,fraction\n"0001",abc\n', 'corse'), /fraction/)
  assert.throws(() => parseFractionOutput('sheet,fraction\n"0001",\n', 'corse'), /fraction/)
})

test('computeRows runs the commands in order and parses the output', () => {
  const calls = []
  const exec = (cmd, args, opts) => {
    calls.push([cmd, args, opts?.capture === true])
    return opts?.capture ? 'sheet,fraction\n"0001",0.5\n' : ''
  }
  const removed = []
  const rows = computeRows({
    region: 'corse', layer: 'S_FGEOL', source: 'm.geojson', gpkg: 'f.gpkg', sheets: 's.geojson',
    exec, removeFile: (p) => removed.push(p),
  })
  assert.deepEqual(removed, ['f.gpkg'])
  assert.deepEqual(calls.map((c) => [c[0], c[2]]), [['ogr2ogr', false], ['ogr2ogr', false], ['ogr2ogr', true]])
  assert.deepEqual(rows, [{ sheet: '0001', region: 'corse', fraction: 0.5 }])
})

const CLEAN = ['=== Region: Corse (2 departments) ===', '  [download] Department 2A (GEO050K_HARM_2A)...', '  [clip] Clipping S_FGEOL to France border...', '=== Skipping PMTiles (SKIP_TILES=1) ==='].join('\n')

test('findConvertWarnings ignores a clean run, including the PMTiles skip line', () => {
  assert.deepEqual(findConvertWarnings(CLEAN), [])
})

test('findConvertWarnings returns every [warn] and unclipped line', () => {
  const out = [
    CLEAN,
    '  [warn] Failed to download department 2B (GEO050K_HARM_2B) — skipping',
    '  [warn] No S_FGEOL.shp found for department 2A',
    '  [warn] No GeoJSON files found for layer S_FGEOL',
    '  [warn] Clip failed for S_FGEOL — using unclipped data',
  ].join('\n')
  assert.equal(findConvertWarnings(out).length, 4)
  assert.ok(findConvertWarnings(out)[0].includes('2B'))
  assert.deepEqual(findConvertWarnings('  rien de grave but using unclipped data'), ['  rien de grave but using unclipped data'])
})

test('assertConvertClean throws naming the region and the lines', () => {
  assert.doesNotThrow(() => assertConvertClean('corse', CLEAN))
  assert.throws(
    () => assertConvertClean('corse', CLEAN + '\n  [warn] Failed to download department 2B — skipping'),
    (e) => e.message.includes('corse') && e.message.includes('department 2B'),
  )
})
