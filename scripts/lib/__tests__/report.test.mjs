import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildCoverageReport } from '../report.mjs'

const sheets = [
  { sheet: '0132', name: 'Reims', brgmName: 'REIMS', regions: ['grand-est'] },
  { sheet: '0479', name: 'Saint-Nazaire', brgmName: 'ST-NAZAIRE', regions: ['bretagne', 'pays-de-la-loire'] },
  { sheet: '0001', name: 'Mer du Nord', brgmName: 'MER DU NORD', regions: [], reason: 'mer ou étranger, aucune terre française dans l\'emprise' },
  { sheet: '0900', name: 'Autre', brgmName: 'AUTRE', regions: [], reason: 'terre française sans donnée BD Charm-50 dans les 13 régions' },
]
const legacy = [
  { sheet: '0132', name: 'REIMS', region: 'grand-est' },
  { sheet: '0479', name: 'ST-NAZAIRE', region: 'pays-de-la-loire' },
  { sheet: '0900', name: 'AUTRE', region: 'occitanie' },
]
const truncated = ['0479']
const args = { sheets, legacy, truncated, threshold: 0.01 }

const section = (md, title) => {
  const start = md.indexOf(`## ${title}`)
  assert.notEqual(start, -1, `section manquante : ${title}`)
  const next = md.indexOf('\n## ', start + 1)
  return md.slice(start, next === -1 ? undefined : next)
}

test('toutes les sections sont présentes et dans l\'ordre', () => {
  const md = buildCoverageReport(args)
  const titles = ['Liens en http', 'Comptes', 'Feuilles sans région', 'Feuilles dans plusieurs régions', 'Changements par rapport à l\'ancienne liste', 'Noms tronqués conservés']
  const idx = titles.map((t) => md.indexOf(`## ${t}`))
  assert.ok(idx.every((i) => i > 0))
  assert.deepEqual([...idx].sort((a, b) => a - b), idx)
  assert.match(md.split('\n')[0], /^# /)
  assert.match(md, /SCAN_F_GEOL50_CATALOG/)
  assert.match(md, /BD Charm-50 2019/)
  assert.match(md, /1 %/)
  assert.match(md, /NOTICE_BASE_URL/)
})

test('comptes', () => {
  const s = section(buildCoverageReport(args), 'Comptes')
  assert.match(s, /\| Feuilles \| 4 \|/)
  assert.match(s, /\| Rattachées à au moins une région \| 2 \|/)
  assert.match(s, /\| Sans région \| 2 \|/)
  assert.match(s, /\| Dans plusieurs régions \| 1 \|/)
  assert.match(s, /\| bretagne \| 1 \|/)
  assert.match(s, /\| pays-de-la-loire \| 1 \|/)
  assert.ok(s.indexOf('| bretagne |') < s.indexOf('| grand-est |'))
})

test('feuilles sans région triées, avec raison', () => {
  const s = section(buildCoverageReport(args), 'Feuilles sans région')
  assert.ok(s.indexOf('| 0001 |') < s.indexOf('| 0900 |'))
  assert.match(s, /\| 0001 \| Mer du Nord \| mer ou étranger/)
  assert.match(s, /\| 0900 \| Autre \| terre française sans donnée/)
})

test('feuille sans région ni raison : erreur explicite', () => {
  const bad = [{ sheet: '0777', name: 'X', brgmName: 'X', regions: [] }]
  assert.throws(() => buildCoverageReport({ ...args, sheets: bad }), /feuille 0777 sans région ni raison/)
})

test('numéro tronqué inconnu : erreur', () => {
  assert.throws(() => buildCoverageReport({ ...args, truncated: ['9999'] }), /9999/)
})

test('les | des noms sont échappés', () => {
  const md = buildCoverageReport({ ...args, sheets: [...sheets, { sheet: '0500', name: 'A|B', brgmName: 'A|B', regions: ['x', 'y'] }] })
  assert.match(md, /\| 0500 \| A\\\|B \|/)
})

test('régions triées à l\'affichage sans muter l\'entrée', () => {
  const input = { sheet: '0500', name: 'N', brgmName: 'N', regions: ['b', 'a'] }
  const md = buildCoverageReport({ ...args, sheets: [...sheets, input] })
  assert.match(md, /\| 0500 \| N \| a, b \|/)
  assert.deepEqual(input.regions, ['b', 'a'])
})

test('feuilles multi-régions', () => {
  const s = section(buildCoverageReport(args), 'Feuilles dans plusieurs régions')
  assert.match(s, /\| 0479 \| Saint-Nazaire \| bretagne, pays-de-la-loire \|/)
  assert.doesNotMatch(s, /0132/)
})

test('changements : régions différentes et feuilles absentes de l\'ancienne liste', () => {
  const s = section(buildCoverageReport(args), 'Changements par rapport à l\'ancienne liste')
  assert.match(s, /\| 0479 \| Saint-Nazaire \| pays-de-la-loire \| bretagne, pays-de-la-loire \|/)
  assert.match(s, /\| 0900 \| Autre \| occitanie \| aucune \|/)
  assert.match(s, /\| 0001 \| Mer du Nord \| absente \| aucune \|/)
  assert.doesNotMatch(s, /0132/)
  assert.ok(s.indexOf('| 0001 |') < s.indexOf('| 0479 |'))
})

test('noms tronqués', () => {
  const s = section(buildCoverageReport(args), 'Noms tronqués conservés')
  assert.match(s, /\| 0479 \| Saint-Nazaire \| ST-NAZAIRE \|/)
})

test('sections vides : mention explicite', () => {
  const md = buildCoverageReport({ sheets: [sheets[0]], legacy: [legacy[0]], truncated: [], threshold: 0.01 })
  assert.match(section(md, 'Feuilles sans région'), /Aucune\./)
  assert.match(section(md, 'Noms tronqués conservés'), /Aucun\./)
})

test('déterministe, sans date, sans tiret espacé', () => {
  const a = buildCoverageReport(args)
  const b = buildCoverageReport({ ...args, sheets: [...sheets].reverse() })
  assert.equal(a, b)
  assert.doesNotMatch(a, /\d{4}-\d{2}-\d{2}/)
  assert.doesNotMatch(a, / [-–—] |—/)
  assert.ok(a.endsWith('\n'))
})
