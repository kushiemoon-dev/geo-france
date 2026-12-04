import { beforeAll, describe, it, expect } from 'vitest'
import { NOTICES, SHEETS, groupByRegion, type Sheet } from '../notices.ts'

const sheet = (n: string, regions: string[]): Sheet => ({
  sheet: n,
  name: `Feuille ${n}`,
  brgmName: `FEUILLE ${n}`,
  url: `http://ficheinfoterre.brgm.fr/Notices/${n}N.pdf`,
  regions,
  bbox: [0, 40, 1, 41],
})

describe('groupByRegion', () => {
  const input: readonly Sheet[] = [
    sheet('0300', ['bretagne']),
    sheet('0100', ['normandie', 'bretagne']),
    sheet('0200', []),
  ]
  const result = groupByRegion(input)
  const list = (region: string) => result[region] ?? []

  it('place une feuille multi-région dans chaque liste', () => {
    expect(list('normandie').map((n) => n.sheet)).toEqual(['0100'])
    expect(list('bretagne').map((n) => n.sheet)).toContain('0100')
  })

  it('trie chaque liste par numéro de feuille', () => {
    expect(list('bretagne').map((n) => n.sheet)).toEqual(['0100', '0300'])
  })

  it('ignore les feuilles sans région', () => {
    const all = Object.values(result).flat()
    expect(all.some((n) => n.sheet === '0200')).toBe(false)
  })

  it('ne garde que sheet, name et url', () => {
    expect(Object.keys(list('normandie')[0] ?? {}).sort()).toEqual(['name', 'sheet', 'url'])
  })

  it('ne mute pas ses entrées', () => {
    const fresh: Sheet[] = [
      sheet('0300', ['bretagne']),
      sheet('0100', ['normandie', 'bretagne']),
      sheet('0200', []),
    ]
    const snapshot = structuredClone(fresh)
    groupByRegion(fresh)
    expect(fresh).toEqual(snapshot)
  })
})

// Intégration sur le vrai JSON : rouge tant que l'étape 10 n'a pas généré notices.generated.json.
describe('notices.generated.json (intégration)', () => {
  beforeAll(() => {
    expect(SHEETS.length).toBe(1059)
  })

  const byNumber = (n: string) => SHEETS.find((s) => s.sheet === n)
  const regionsOf = (n: string) => byNumber(n)?.regions ?? []
  const sheetsIn = (region: string) => (NOTICES[region] ?? []).map((n) => n.sheet)

  it('sépare par « – » les lieux des feuilles multi-lieux', () => {
    expect(byNumber('0032')!.name).toBe('Saint-Valery-sur-Somme – Eu')
    expect(byNumber('0021')!.name).toBe('Saint-Amand – Crespin – Mons')
    expect(byNumber('0799')!.name).toBe('Névache – Bardonecchia – Modane')
  })

  it('contient 1059 feuilles dont 0042, 0043, 0948, 1044, 1029, 1104', () => {
    expect(SHEETS).toHaveLength(1059)
    for (const n of ['0042', '0043', '0948', '1044', '1029', '1104']) {
      expect(byNumber(n), `feuille ${n}`).toBeDefined()
    }
  })

  it('chaque entrée a les 6 champs avec les bons types', () => {
    for (const s of SHEETS) {
      expect(Object.keys(s).sort(), `feuille ${s.sheet}`).toEqual([
        'bbox',
        'brgmName',
        'name',
        'regions',
        'sheet',
        'url',
      ])
      expect(s.sheet, `feuille ${s.sheet}`).toMatch(/^\d{4}$/)
      expect(typeof s.name, `feuille ${s.sheet}`).toBe('string')
      expect(typeof s.brgmName, `feuille ${s.sheet}`).toBe('string')
      expect(Array.isArray(s.regions), `feuille ${s.sheet}`).toBe(true)
    }
  })

  it('bbox cohérent et dans une France élargie', () => {
    for (const s of SHEETS) {
      const [minX, minY, maxX, maxY] = s.bbox
      expect(minX, `feuille ${s.sheet}`).toBeLessThan(maxX)
      expect(minY, `feuille ${s.sheet}`).toBeLessThan(maxY)
      expect(minX, `feuille ${s.sheet}`).toBeGreaterThan(-6)
      expect(maxX, `feuille ${s.sheet}`).toBeLessThan(10)
      expect(minY, `feuille ${s.sheet}`).toBeGreaterThan(40)
      expect(maxY, `feuille ${s.sheet}`).toBeLessThan(52)
    }
  })

  it('url conforme à la forme attendue', () => {
    for (const s of SHEETS) {
      expect(s.url, `feuille ${s.sheet}`).toBe(
        `http://ficheinfoterre.brgm.fr/Notices/${s.sheet}N.pdf`
      )
    }
  })

  it('rattachements de référence', () => {
    for (const n of ['0132', '0157']) expect(regionsOf(n), `feuille ${n}`).toContain('grand-est')
    for (const n of ['0060', '0078', '0101'])
      expect(regionsOf(n), `feuille ${n}`).toContain('normandie')
    expect(regionsOf('0479'), 'feuille 0479').toContain('pays-de-la-loire')
  })

  it('la Corse contient 1104, 1105, 1123, 1124', () => {
    expect(byNumber('1104')!.bbox[0]).toBeGreaterThan(8)
    expect((NOTICES.corse ?? []).length).toBeGreaterThan(7)
    for (const n of ['1104', '1105', '1123', '1124'])
      expect(sheetsIn('corse'), `feuille ${n}`).toContain(n)
  })

  // Motifs cherchés dans brgmName (nom BRGM en majuscules, tel quel dans le catalogue).
  // Absents du catalogue WFS (feuilles non éditées, numéros manquants 0092, 0446-0448, 1025) :
  // PIEUX, GUERANDE, JEAN-DE-LUZ/HENDAYE. Aucun motif de remplacement n'existe, ils sont omis.
  const patterns: [string, RegExp][] = [
    ['MARSEILLE', /MARSEILLE/],
    ['PERPIGNAN', /PERPIGNAN/],
    ['CARCASSONNE', /CARCASSONNE/],
    ['DIEPPE', /DIEPPE/],
    ['SABLES', /SABLES/],
    ['TOULON', /TOULON/],
    ['HYERES', /HYERES/],
    ['PAU', /\bPAU\b/],
    ['TARBES', /TARBES/],
    ['LIMOUX', /LIMOUX/],
    ['QUILLAN', /QUILLAN/],
  ]
  it.each(patterns)('motif %s : au moins une feuille, toutes rattachées', (_label, re) => {
    const matches = SHEETS.filter((s) => re.test(s.brgmName))
    expect(matches.length).toBeGreaterThan(0)
    for (const s of matches) expect(s.regions.length, `feuille ${s.sheet}`).toBeGreaterThan(0)
  })

  it('noms normalisés', () => {
    expect(byNumber('0878')?.name).toBe('Villeneuve-sur-Lot')
    expect(byNumber('0963')?.name).toBe('Saint-Martin-de-Londres')
    expect(byNumber('0559')?.name).toBe("Île d'Yeu")
    expect(byNumber('0416')?.name).toBe('Auray-Quiberon')
    expect(byNumber('0289')?.name).toBe('Nogent-le-Rotrou')
    expect(byNumber('0878')?.brgmName).toBe('VILLEUVE-SUR-LOT')
    expect(byNumber('0193')?.name).toBe('Pont-à-Mousson')
    expect(byNumber('0848')?.name).toBe('Aiguilles – Col Saint-Martin')
    expect(byNumber('0032')?.name).toBe('Saint-Valery-sur-Somme – Eu')
    expect(byNumber('0799')?.name).toBe('Névache – Bardonecchia – Modane')
  })

  it('aucun nom avec St-/Ste- (début ou milieu), double espace, tiret espacé ni tiret cadratin ; « – » seulement entre deux lieux', () => {
    for (const s of SHEETS) {
      const msg = `feuille ${s.sheet}`
      expect(s.name, msg).not.toMatch(/(^|[- ])Ste?-/)
      expect(s.name, msg).not.toMatch(/ {2}/)
      expect(s.name, msg).not.toMatch(/ -|- /)
      expect(s.name, msg).not.toMatch(/—/)
      expect(s.name, msg).not.toMatch(/(^|[^ ])–|–($|[^ ])/)
    }
  })
})
