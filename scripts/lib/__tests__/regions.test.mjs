import test from 'node:test'
import assert from 'node:assert/strict'
import {
  REGION_MIN_FRACTION,
  formatFractionsCsv,
  parseFractionsCsv,
  assignRegions,
  orphanReason,
  sheetsToGeoJson,
  fractionSql,
} from '../regions.mjs'

const row = (sheet, region, fraction) => ({ sheet, region, fraction })

test('REGION_MIN_FRACTION vaut 1 %', () => {
  assert.equal(REGION_MIN_FRACTION, 0.01)
})

test('CSV : en-tete, tri feuille puis region, 6 decimales, lignes > 0 seulement', () => {
  const csv = formatFractionsCsv([
    row('0132', 'grand-est', 0.5),
    row('0042', 'bretagne', 0.123456789),
    row('0132', 'france', 1),
    row('0042', 'normandie', 0),
  ])
  assert.equal(
    csv,
    'sheet,region,fraction\n0042,bretagne,0.123457\n0132,france,1.000000\n0132,grand-est,0.500000\n',
  )
})

test('CSV : aller-retour stable', () => {
  const rows = [row('0132', 'grand-est', 0.5), row('0042', 'bretagne', 0.25)]
  const csv = formatFractionsCsv(rows)
  const parsed = parseFractionsCsv(csv)
  assert.deepEqual(parsed, [row('0042', 'bretagne', 0.25), row('0132', 'grand-est', 0.5)])
  assert.equal(formatFractionsCsv(parsed), csv)
})

test('parseFractionsCsv ignore les lignes vides et rejette un en-tete invalide', () => {
  assert.deepEqual(parseFractionsCsv('sheet,region,fraction\n\n'), [])
  assert.throws(() => parseFractionsCsv('a,b,c\n0001,x,0.1\n'), /en-tete/)
  assert.throws(() => parseFractionsCsv('sheet,region,fraction\n0001,x\n'), /ligne/)
  assert.throws(() => parseFractionsCsv('sheet,region,fraction\n0001,x,abc\n'), /fraction/)
})

test('assignRegions : seuil, une region si l\'autre est sous le seuil', () => {
  const m = assignRegions([row('0001', 'bretagne', 0.3), row('0001', 'normandie', 0.005)])
  assert.deepEqual(m.get('0001'), ['bretagne'])
})

test('assignRegions : deux regions, slugs tries', () => {
  const m = assignRegions([row('0001', 'normandie', 0.35), row('0001', 'bretagne', 0.4)])
  assert.deepEqual(m.get('0001'), ['bretagne', 'normandie'])
})

test('assignRegions : aucune au seuil, region du maximum', () => {
  const m = assignRegions([row('0001', 'normandie', 0.002), row('0001', 'bretagne', 0.004)])
  assert.deepEqual(m.get('0001'), ['bretagne'])
})

test('assignRegions : france exclue du rattachement', () => {
  const m = assignRegions([row('0001', 'france', 1), row('0001', 'corse', 0.5)])
  assert.deepEqual(m.get('0001'), ['corse'])
})

test('assignRegions : feuille sans ligne regionale donne []', () => {
  const m = assignRegions([row('0002', 'france', 0.9), row('0003', 'corse', 0)])
  assert.deepEqual(m.get('0002'), [])
  assert.deepEqual(m.get('0003'), [])
  assert.equal(m.has('0004'), false)
})

test('orphanReason : mer ou etranger sans ligne france', () => {
  assert.equal(
    orphanReason('0001', [row('0002', 'france', 1)]),
    'mer ou étranger, aucune terre française dans l\'emprise',
  )
})

test('orphanReason : terre francaise sans donnee avec ligne france', () => {
  assert.equal(
    orphanReason('0001', [row('0001', 'france', 0.4)]),
    'terre française sans donnée BD Charm-50 dans les 13 régions',
  )
})

test('sheetsToGeoJson : FeatureCollection, propriete sheet, anneau ferme', () => {
  const open = [[0, 0], [1, 0], [1, 1], [0, 1]]
  const closed = [[0, 0], [1, 0], [1, 1], [0, 0]]
  const fc = sheetsToGeoJson([
    { sheet: '0001', ring: open },
    { sheet: '0002', ring: closed },
  ])
  assert.equal(fc.type, 'FeatureCollection')
  assert.equal(fc.features.length, 2)
  assert.equal(fc.features[0].properties.sheet, '0001')
  assert.equal(fc.features[0].geometry.type, 'Polygon')
  assert.deepEqual(fc.features[0].geometry.coordinates[0], [...open, [0, 0]])
  assert.deepEqual(fc.features[1].geometry.coordinates[0], closed)
  assert.equal(open.length, 4)
})

test('fractionSql : couche, rtree et jointure', () => {
  const sql = fractionSql('S_FGEOL')
  assert.match(sql, /JOIN S_FGEOL f/)
  assert.match(sql, /rtree_S_FGEOL_geom/)
  assert.match(sql, /ST_Intersects\(s\.geom, f\.geom\)/)
  assert.match(sql, /GROUP BY s\.sheet/)
  assert.doesNotMatch(sql, /<layer>/)
  assert.match(fractionSql('land'), /rtree_land_geom/)
})

test('CSV : fraction arrondie a zero ecartee, aller-retour stable', () => {
  const csv = formatFractionsCsv([row('0001', 'corse', 4e-7), row('0001', 'bretagne', 0.5)])
  assert.equal(csv, 'sheet,region,fraction\n0001,bretagne,0.500000\n')
  assert.equal(formatFractionsCsv(parseFractionsCsv(csv)), csv)
})

test('assignRegions : egalite sur le max departagee par slug croissant', () => {
  const m = assignRegions([row('0001', 'normandie', 0.004), row('0001', 'bretagne', 0.004)])
  assert.deepEqual(m.get('0001'), ['bretagne'])
})

test('assignRegions : seuil inclusif a 0.01, exclusif en dessous', () => {
  const m = assignRegions([
    row('0001', 'bretagne', 0.5),
    row('0001', 'normandie', 0.01),
    row('0001', 'corse', 0.0099),
  ])
  assert.deepEqual(m.get('0001'), ['bretagne', 'normandie'])
})

test('sheetsToGeoJson : anneau de moins de 3 points rejete', () => {
  assert.throws(() => sheetsToGeoJson([{ sheet: '0001', ring: [[0, 0], [1, 1]] }]), /0001/)
  assert.throws(() => sheetsToGeoJson([{ sheet: '0002', ring: [] }]), /0002/)
})

test('parseFractionsCsv rejects a duplicate (sheet, region) pair', () => {
  assert.throws(
    () => parseFractionsCsv('sheet,region,fraction\n0001,corse,0.5\n0001,corse,0.6\n'),
    /0001,corse/,
  )
})

test('REGION_SLUGS lists the 13 regions, sorted', async () => {
  const { REGION_SLUGS } = await import('../regions.mjs')
  assert.equal(REGION_SLUGS.length, 13)
  assert.deepEqual([...REGION_SLUGS], [...REGION_SLUGS].sort())
  assert.ok(REGION_SLUGS.includes('corse'))
})
