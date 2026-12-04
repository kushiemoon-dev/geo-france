import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeSheetName } from '../sheet-names.mjs'
import { parseCatalogueGml } from '../catalogue.mjs'

const realFixes = JSON.parse(
  readFileSync(new URL('../../sheet-name-fixes.json', import.meta.url), 'utf8'),
)
const fx = (words = {}, bySheet = {}) => ({ bySheet, words, truncated: [] })
const real = (sheet, name) => normalizeSheetName(sheet, name, realFixes)

test('bySheet override wins and is returned as is', () => {
  assert.equal(normalizeSheetName('0878', 'VILLEUVE-SUR-LOT', fx({}, { '0878': 'Villeneuve-sur-Lot' })), 'Villeneuve-sur-Lot')
})

test('mandatory sheet overrides with the real table', () => {
  assert.equal(real('0878', 'VILLEUVE-SUR-LOT'), 'Villeneuve-sur-Lot')
  assert.equal(real('0963', 'SAINT-MARTIN-SE-LONDRES'), 'Saint-Martin-de-Londres')
  assert.equal(real('0559', "ILED'YEU"), "Île d'Yeu")
  assert.equal(real('0416', 'AUARY-QUIBERON'), 'Auray-Quiberon')
  assert.equal(real('0289', 'NOGENT-LE-RETROU'), 'Nogent-le-Rotrou')
  assert.equal(real('0193', 'PONT-A -MOUSSON'), 'Pont-à-Mousson')
  assert.equal(real('0848', 'AIGUILLES  COL SAINT-MARTIN'), 'Aiguilles – Col Saint-Martin')
  assert.equal(real('0032', 'ST-VALERY-SUR-SOMME EU'), 'Saint-Valery-sur-Somme – Eu')
  assert.equal(real('0799', 'NEVACHE- BARDONECCHIA-MODANE'), 'Névache – Bardonecchia – Modane')
})

test('real table, names with a missing hyphen', () => {
  assert.equal(real('0562', 'LA ROCHE SUR YON'), 'La Roche-sur-Yon')
  assert.equal(real('0572', 'SAINT AMAND MONTROND'), 'Saint-Amand-Montrond')
  assert.equal(real('0979', "AIRE SUR L'ADOUR"), "Aire-sur-l'Adour")
  assert.equal(real('0882', 'VILLEFRANCHE DE ROUERGUE'), 'Villefranche-de-Rouergue')
  assert.equal(real('0633', 'LA ROCHELLE - ILE-DE-RE'), 'La Rochelle – Île de Ré')
})

test('automatic rule: spaced dashes become a single hyphen', () => {
  assert.equal(normalizeSheetName('0984', 'TOULOUSE - EST', fx()), 'Toulouse-Est')
  assert.equal(normalizeSheetName('0113', 'LONGWY - AUDUN-LE-ROMAN', fx()), 'Longwy-Audun-le-Roman')
  assert.equal(normalizeSheetName('0001', 'A- B', fx()), 'A-B')
  assert.equal(normalizeSheetName('0001', 'A -B', fx()), 'A-B')
})

test('automatic rule: ST and STE expand to Saint and Sainte', () => {
  assert.equal(
    normalizeSheetName('0621', 'ST-POURCAIN-SUR-SIOULE', fx({ POURCAIN: 'Pourçain' })),
    'Saint-Pourçain-sur-Sioule',
  )
  assert.equal(normalizeSheetName('0160', 'STE-MENEHOULD', fx()), 'Sainte-Menehould')
  assert.equal(normalizeSheetName('0913', 'PONT-ST-ESPRIT', fx()), 'Pont-Saint-Esprit')
  assert.equal(normalizeSheetName('0001', 'ST JULIEN', fx()), 'Saint Julien')
  assert.equal(normalizeSheetName('0001', 'STENAY', fx()), 'Stenay')
})

test('automatic rule: legitimate spaces and particles', () => {
  assert.equal(normalizeSheetName('0358', 'LE MANS', fx()), 'Le Mans')
  assert.equal(normalizeSheetName('0344', 'POINTE DU RAZ', fx()), 'Pointe du Raz')
  assert.equal(normalizeSheetName('0597', "BOURBON L'ARCHAMBAULT", fx()), "Bourbon l'Archambault")
  assert.equal(normalizeSheetName('0214', "L'AIGLE", fx()), "L'Aigle")
  assert.equal(normalizeSheetName('0001', 'DE GAULLE', fx()), 'De Gaulle')
  assert.equal(normalizeSheetName('0001', '  LE   MANS  ', fx()), 'Le Mans')
})

test('automatic rule: words table', () => {
  assert.equal(normalizeSheetName('0189', 'CHALONS-SUR-MARNE', fx({ CHALONS: 'Châlons' })), 'Châlons-sur-Marne')
  assert.equal(real('0189', 'CHALONS-SUR-MARNE'), 'Châlons-sur-Marne')
  assert.equal(real('0642', 'GUERET'), 'Guéret')
  assert.equal(real('0965', 'NIMES'), 'Nîmes')
})

test('real table, reviewed hyphen and accent fixes', () => {
  assert.equal(real('0162', 'VIGNEULLES-LES-HATTONCHATEL'), 'Vigneulles-lès-Hattonchâtel')
  assert.equal(real('0423', "LE LION D'ANGERS"), "Le Lion-d'Angers")
  assert.equal(real('0740', "LA TOUR D'AUVERGNE"), "La Tour-d'Auvergne")
  assert.equal(real('0295', 'MONTEREAU-FAUT-YONNE'), 'Montereau-Fault-Yonne')
  assert.equal(real('0587', "COULONGE-SUR-L'AUTIZE"), "Coulonges-sur-l'Autize")
  assert.equal(real('0592', 'BELABRE'), 'Bélâbre')
})

test('real table, Corsica and south-east sheets of the second catalogue page', () => {
  assert.equal(real('0584', "LES SABLES D'OLONNES - LONGEVILLE"), "Les Sables-d'Olonne – Longeville")
  assert.equal(real('1024', 'FREJUS-CANNES'), 'Fréjus-Cannes')
  assert.equal(real('1044', 'AUBAGNE - MARSEILLE'), 'Aubagne-Marseille')
  assert.equal(real('1050', 'TARDET-SORHOLUS'), 'Tardets-Sorholus')
  assert.equal(real('1097', 'ARGELES-SUR-MER CERBERE'), 'Argelès-sur-Mer – Cerbère')
  assert.equal(real('1127', 'SOTTA-BONIFACIO SANTA-TERESA-DI-GALLURA'), 'Sotta – Bonifacio – Santa-Teresa-di-Gallura')
  assert.equal(real('1049', 'ST-JEAN-PIED-DE-PORT'), 'Saint-Jean-Pied-de-Port')
})

test('truncated is a list of 4-digit sheets', () => {
  assert.deepEqual(realFixes.truncated, ['0060', '0103', '0184', '0494', '0674', '0791'])
})

test('fixes file keys are sorted in the file text', () => {
  const text = readFileSync(new URL('../../sheet-name-fixes.json', import.meta.url), 'utf8')
  for (const section of ['bySheet', 'words']) {
    const body = text.split(`"${section}": {`)[1].split('\n  }')[0]
    const keys = [...body.matchAll(/^ {4}"([^"]+)":/gm)].map((m) => m[1])
    assert.ok(keys.length > 0)
    assert.deepEqual(keys, [...keys].sort())
  }
})

test('real table: every bySheet value is clean', () => {
  for (const [sheet, name] of Object.entries(realFixes.bySheet)) {
    assert.match(sheet, /^\d{4}$/)
    assert.doesNotMatch(name, /^Ste?-|  | -|- |&/, `${sheet} ${name}`)
  }
})

test('real catalogue: ST/STE inside a name become Saint/Sainte in every segment', () => {
  const gml = readFileSync(new URL('../../../data/brgm-geol50-catalogue.gml', import.meta.url), 'utf8')
  const abbreviated = parseCatalogueGml(gml).filter((s) => /(^|[- ])STE?[- ]/.test(s.brgmName))
  assert.equal(abbreviated.filter((s) => !/^STE?[- ]/.test(s.brgmName)).length, 8)
  for (const { sheet, brgmName } of abbreviated) {
    const name = real(sheet, brgmName)
    assert.doesNotMatch(name, /(^|[- ])Ste?-/, `${sheet} ${brgmName} -> ${name}`)
    assert.match(name, /(^|[- ])Sainte?-/, `${sheet} ${brgmName} -> ${name}`)
  }
})
