import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { annotateFeatureLine, annotateFile } from '../annotate.mjs'

const feature = (notation, descr, comma = ',') =>
  `{ "type": "Feature", "properties": { "NOTATION": ${JSON.stringify(notation)}, "DESCR": ${JSON.stringify(descr)} }, "geometry": null }${comma}`

const props = (line) => JSON.parse(line.replace(/,$/, '')).properties

test('adds AGE_UNIT from a dated DESCR and ROCK_TYPE from its words', () => {
  const out = annotateFeatureLine(feature('d5sâ', 'Basaltes, dolérites et diabases (Givétien)'))
  assert.deepEqual(props(out), {
    NOTATION: 'd5sâ',
    DESCR: 'Basaltes, dolérites et diabases (Givétien)',
    AGE_UNIT: 'devonien',
    ROCK_TYPE: 'volcanique',
  })
})

test('uses the notation when DESCR has no dated mention', () => {
  const out = annotateFeatureLine(feature('j3', 'Calcaires oolithiques'))
  assert.equal(props(out).AGE_UNIT, 'jurassique-moy')
  assert.equal('ROCK_TYPE' in props(out), false)
})

test('adds only ROCK_TYPE when the age is unknown', () => {
  const out = annotateFeatureLine(feature('ã2', 'Filons de granites'))
  assert.equal('AGE_UNIT' in props(out), false)
  assert.equal(props(out).ROCK_TYPE, 'plutonique')
})

test('leaves a neutral feature byte for byte unchanged', () => {
  const line = feature('zzz', 'Formation sans âge')
  assert.equal(annotateFeatureLine(line), line)
})

test('keeps the trailing comma, or its absence on the last feature', () => {
  assert.ok(annotateFeatureLine(feature('c2', 'Craies', ',')).endsWith(','))
  assert.ok(annotateFeatureLine(feature('c2', 'Craies', '')).endsWith('}'))
})

test('does not touch header and footer lines', () => {
  for (const line of ['{', '"type": "FeatureCollection",', '"features": [', ']', '}', '']) {
    assert.equal(annotateFeatureLine(line), line)
  }
})

test('reads the compact GDAL layout without spaces', () => {
  const line = '{"type":"Feature","properties":{"NOTATION":"c2","DESCR":"Craies"},"geometry":null},'
  const out = annotateFeatureLine(line)
  assert.equal(props(out).AGE_UNIT, 'cretace-sup')
  assert.ok(out.endsWith(','))
})

test('tolerates a feature without DESCR', () => {
  const line = '{ "type": "Feature", "properties": { "NOTATION": "c2" }, "geometry": null },'
  assert.equal(props(annotateFeatureLine(line)).AGE_UNIT, 'cretace-sup')
})

test('annotateFile rewrites a whole collection through a temporary file', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'annotate-'))
  try {
    const input = join(dir, 'in.geojson')
    const output = join(dir, 'out.geojson')
    const lines = ['{', '"type": "FeatureCollection",', '"features": [', feature('c2', 'Craies'), feature('zzz', 'x', ''), ']', '}']
    writeFileSync(input, lines.join('\n') + '\n')
    const count = await annotateFile(input, output)
    assert.equal(count, 1)
    const parsed = JSON.parse(readFileSync(output, 'utf8'))
    assert.equal(parsed.features[0].properties.AGE_UNIT, 'cretace-sup')
    assert.equal('AGE_UNIT' in parsed.features[1].properties, false)
    assert.deepEqual(readdirSync(dir).sort(), ['in.geojson', 'out.geojson'])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('annotateFile leaves no output and no temporary file when the input is missing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'annotate-'))
  try {
    await assert.rejects(annotateFile(join(dir, 'absent.geojson'), join(dir, 'out.geojson')))
    assert.deepEqual(readdirSync(dir), [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('does not throw on null NOTATION or DESCR', () => {
  const line = '{"type":"Feature","properties":{"NOTATION":null,"DESCR":null},"geometry":null}'
  assert.equal(annotateFeatureLine(line), line)
})

