import { describe, expect, it } from 'vitest'
import { AGE_UNITS, ageUnitFor, descrAgeFor, formationAge } from '../age-units.ts'
import { STRATI_TERMS } from '../strati-terms.ts'

const keyOf = (notation: string, descr: string) => formationAge(notation, descr).unit?.key

describe('AGE_UNITS', () => {
  it('has unique keys, older bound first, and valid parents', () => {
    const keys = AGE_UNITS.map((u) => u.key)
    expect(new Set(keys).size).toBe(keys.length)
    for (const u of AGE_UNITS) {
      expect(u.startMa, u.key).toBeGreaterThan(u.endMa)
      expect(u.color, u.key).toMatch(/^#[0-9A-F]{6}$/)
      if (u.parent) expect(keys, u.key).toContain(u.parent)
    }
  })

  it('is ordered from the youngest to the oldest unit start', () => {
    const leaves = AGE_UNITS.filter((u) => !AGE_UNITS.some((p) => p.parent === u.key))
    for (let i = 1; i < leaves.length; i++) {
      expect(leaves[i]!.startMa).toBeGreaterThanOrEqual(leaves[i - 1]!.startMa)
    }
  })

  it('keeps the bounds of strati-terms for the systems it shares', () => {
    const pairs: Array<[string, string]> = [
      ['permien', 'permien'],
      ['carbonifere', 'carbonifere'],
      ['devonien', 'devonien'],
      ['trias', 'trias'],
      ['jurassique', 'jurassique'],
      ['cretace', 'cretace'],
      ['paleogene', 'paleogene'],
      ['neogene', 'neogene'],
    ]
    for (const [unit, term] of pairs) {
      const u = AGE_UNITS.find((x) => x.key === unit)!
      expect(u.startMa, unit).toBeCloseTo(STRATI_TERMS[term]!.ageStartMa, 1)
      expect(u.endMa, unit).toBeCloseTo(STRATI_TERMS[term]!.ageEndMa, 1)
    }
  })
})

describe('ageUnitFor', () => {
  it('returns the finest unit that fully contains the interval', () => {
    expect(ageUnitFor(387.7, 382.7)?.key).toBe('devonien')
    expect(ageUnitFor(100.5, 93.9)?.key).toBe('cretace-sup')
    expect(ageUnitFor(145, 100.5)?.key).toBe('cretace-inf')
    expect(ageUnitFor(0.115, 0.0117)?.key).toBe('pleistocene')
    expect(ageUnitFor(0.0117, 0)?.key).toBe('holocene')
  })

  it('falls back to the parent when the interval spans several leaves', () => {
    expect(ageUnitFor(145, 66)?.key).toBe('cretace')
    expect(ageUnitFor(2.58, 0)?.key).toBe('quaternaire')
    expect(ageUnitFor(23.03, 2.58)?.key).toBe('neogene')
  })

  it('returns null when the interval overflows every unit', () => {
    expect(ageUnitFor(358.9, 251.9)).toBeNull()
    expect(ageUnitFor(538.8, 251.9)).toBeNull()
    expect(ageUnitFor(5.33, 0)).toBeNull()
  })

  it('accepts a 0.01 Ma tolerance on the bounds', () => {
    expect(ageUnitFor(5.33, 2.58)?.key).toBe('pliocene')
    expect(ageUnitFor(145.005, 100.5)?.key).toBe('cretace-inf')
  })
})

describe('formationAge, real BD Charm-50 couples', () => {
  it('Givet: Givétien is the Devonien', () => {
    const age = formationAge('d5gM', 'Grauwackes de Moyenmoutier (Givétien)')
    expect(age.unit?.key).toBe('devonien')
    expect(age.source).toBe('descr')
  })

  it('Autun: Autunien without parseable DESCR falls back to the notation (Permien)', () => {
    const age = formationAge(
      'r1a',
      "Argilites et grès, schistes bitumineux (Autunien, bassin d'Autun)"
    )
    expect(age.unit?.key).toBe('permien')
    expect(age.source).toBe('notation')
  })

  it('Saint-Etienne: Westphalien-Stéphanien is the Carbonifère', () => {
    const age = formationAge(
      'h4-5',
      'Conglomérats, grès et schistes noirs à plantes, anthracite (Westphalien - Stéphanien)'
    )
    expect(age.unit?.key).toBe('carbonifere')
    expect(age.source).toBe('descr')
  })

  it('Le Mans: Cénomanien moyen is the upper Cretaceous', () => {
    expect(keyOf('c1bSM', 'Sables et Grés du Maine (Cénomanien moyen)')).toBe('cretace-sup')
  })

  it('Paris: Lutétien-Priabonien is the Paleogene', () => {
    const descr =
      'Calcaires et marnes de Lys-Saint-Georges et Jeu-les-Bois, Marnes et calcaires de Brenne (Lutétien-Priabonien)'
    expect(keyOf('e5-7CMLys', descr)).toBe('paleogene')
  })

  it('Etampes: Stampien without parenthesis falls back to the notation (Paleogene)', () => {
    const age = formationAge(
      'g1SF',
      'Sables de Fontainebleau, accessoirement grès en place ou peu remanié (versant)'
    )
    expect(age.unit?.key).toBe('paleogene')
    expect(age.source).toBe('notation')
  })

  it('Tregor: Paleoproterozoique (Orosirien) is the Icartien', () => {
    const age = formationAge(
      'ä-æ',
      'Amphibolites, ortogneiss et paragneiss. Paléoprotérozoïque (Orosirien)'
    )
    expect(age.unit?.key).toBe('icartien')
    expect(age.source).toBe('descr')
  })

  it('gives different units to a Carboniferous and a Permian granite', () => {
    const carbo = keyOf('îã', 'Filons - Microgranites en filons (Carbonifère supérieur)')
    const permo = keyOf(
      'ã3-4Gl',
      'Massif plutonique - Granite-granodiorite alumineux à biotite de Glénat (Permien inférieur ?)'
    )
    expect(carbo).toBe('carbonifere')
    expect(permo).toBe('permien')
  })

  it('Chaine des Puys: recent volcanism is Quaternary or finer', () => {
    const descr =
      'Volcanisme du Quaternaire récent de la Chaîne des Puys : Projections scoriacées (cônes volcaniques, lapilli de saupoudrage, faciès de débouchage)'
    const age = formationAge('q4scCP', descr)
    expect(['holocene', 'pleistocene', 'quaternaire']).toContain(age.unit?.key)
  })

  it('Chaine des Puys: Pliocene to Pleistocene range overflows, notation decides', () => {
    const age = formationAge(
      'p2-q1scâCP',
      'Volcanisme du Pliocène supérieur à Pleistocène inférieur de la Chaîne des Puys (prolongement nord) : Scories basaltiques'
    )
    expect(age.source).not.toBe('descr')
  })

  it('locks the n notation to the Lower Cretaceous', () => {
    const age = formationAge('n3', '')
    expect(age.unit?.key).toBe('cretace-inf')
    expect(age.source).toBe('notation')
  })

  it('ignores an overflowing DESCR interval and uses the notation', () => {
    const age = formationAge('r1a', 'Conglomérats (Carbonifère-Permien)')
    expect(age.unit?.key).toBe('permien')
    expect(age.source).toBe('notation')
  })

  it('returns none when the DESCR overflows and the notation has no age', () => {
    expect(formationAge('x?', 'Granite (Paléozoïque)')).toEqual({ unit: null, source: 'none' })
  })

  it('uses the notation when DESCR is empty', () => {
    expect(formationAge('j1', '').source).toBe('notation')
  })

  it('returns none when neither DESCR nor notation gives an age', () => {
    expect(formationAge('', '')).toEqual({ unit: null, source: 'none' })
  })
})

describe('formationAge, water bodies', () => {
  it.each(['hydro', 'Hydro', 'HYDRO', 'GLB'])('%s carries no age', (notation) => {
    const age = formationAge(notation, 'Réseau hydrographique')
    expect(age.unit).toBeNull()
    expect(age.source).toBe('none')
  })
})

describe('formationAge, stage names outside parentheses', () => {
  it('dates OE from the loess adjective', () => {
    expect(formationAge('OE', 'Loess weichséliens carbonatés')).toMatchObject({
      source: 'descr',
      unit: { key: 'pleistocene' },
    })
  })

  it('does not date from cited elements', () => {
    expect(keyOf('OE', 'Alluvions à galets de calcaires bathoniens')).toBe('quaternaire')
    expect(keyOf('OE', 'Altérites du crétacé sup. : argiles')).toBe('quaternaire')
  })

  it('keeps the notation when the text contradicts it', () => {
    expect(keyOf('j2', 'Calcaires turoniens')).toBe('jurassique-inf')
  })

  it('fills the gap when the notation gives no precise age', () => {
    expect(keyOf('¡cS', 'Série sableuse des Landes. Sénonien.')).toBe('cretace-sup')
    expect(keyOf('Mz', 'Holocène : sables')).toBe('holocene')
  })

  it('reads parenthesised qualifiers', () => {
    expect(keyOf('NF2', 'Sables (Pléistocène indifférencié)')).toBe('pleistocene')
    expect(keyOf('NF2', 'Sables éoliens (Tardiglaciaires)')).toBe('pleistocene')
  })

  it('keeps the parenthesised age first', () => {
    expect(keyOf('j2', 'Calcaires (Turonien)')).toBe('cretace-sup')
  })
})

describe('glacial terms and prefixes, real BD Charm-50 couples', () => {
  const WURM = [0.115, 0.0117]
  const HOLOCENE = [0.0117, 0]
  const NONE = [undefined, undefined]
  it.each([
    ['Ly', 'Dépôts lacustres würmiens', WURM, 'pleistocene', 'descr'],
    ['Py', 'Argiles palustres würmiennes (?)', WURM, 'pleistocene', 'descr'],
    ['Pl-m', 'Plateau morainique (Annemasse, Archamps) - Würmien', WURM, 'pleistocene', 'descr'],
    ['OE', 'Loess würmiens', WURM, 'pleistocene', 'descr'],
    ['Fx', 'Alluvions rissiennes', [0.347, 0.13], 'pleistocene', 'descr'],
    ['Fx', 'Alluvions mindéliennes', [0.478, 0.424], 'pleistocene', 'descr'],
    ['Ly', 'Dépôts post-wurmiens de lac et marais', HOLOCENE, 'holocene', 'descr'],
    ['P-L', 'Dépôts lacustres et palustres post-würmiens', HOLOCENE, 'holocene', 'descr'],
    ['T', 'Tourbe (post-würmienne)', HOLOCENE, 'holocene', 'descr'],
    ['U', 'Tufs, travertins, postwürmiens à récents', HOLOCENE, 'holocene', 'descr'],
    [
      'FzL',
      'Alluvions fluviatiles limoneuses des lits majeurs, actuelles et récentes (post-Würm). Holocène',
      HOLOCENE,
      'holocene',
      'descr',
    ],
    [
      'FJz',
      "Cônes de déjection ou d'épandage (vifs ou stabilisés) - post-Würm",
      HOLOCENE,
      'holocene',
      'descr',
    ],
    [
      'Fz',
      'Alluvions fluviatiles post würmiennes et modernes : limons, sables et galets',
      HOLOCENE,
      'holocene',
      'descr',
    ],
    [
      'Gy',
      'Dépots glaciaires (moraines) ancients (argiles, sables, galets, cailloux, blocs), localement à argiles dominantes - Würm à post-Würm',
      [0.115, 0],
      'quaternaire',
      'descr',
    ],
    [
      'Fy-z',
      'Alluvions fluviatiles wurmiennes et post-wurmiennes indifférenciées',
      [0.115, 0],
      'quaternaire',
      'descr',
    ],
    ['R-Fx', "Surface d'érosion fluviatile (ante-)rissienne", NONE, 'quaternaire', 'notation'],
    ['Fx', 'Sables antéwürmiens', NONE, 'quaternaire', 'notation'],
    ['Fx', 'Éboulis du Rissiou', NONE, 'quaternaire', 'notation'],
    [
      'Gx',
      'Sédiments périglaciaire sablo-calcaires rubannés anté-Würm',
      NONE,
      'quaternaire',
      'notation',
    ],
    [
      'Fv-w',
      'Alluvions fluviatiles et fluvio-lacustres ante-rissiennes. Plio-quaternaire (villafranchien ?)',
      NONE,
      'quaternaire',
      'notation',
    ],
    [
      'ñæGP',
      'Série métamorphique ancienne (Massif du Grand-Paradis). Ante-Permien.',
      NONE,
      undefined,
      'none',
    ],
    [
      'æcgLK',
      'Ligne des klippes - Gneiss et conglomérats, mylonites - (Pré-dévonien ?)',
      NONE,
      undefined,
      'none',
    ],
    [
      'RK',
      'Remplissages karstiques argilo-sableux post-saaliens',
      [0.347, 0.13],
      'pleistocene',
      'descr',
    ],
    [
      'fîã3',
      'Roches filoniennes : Micro-alaskite porphyrique (Post Viséen)',
      [346.7, 330.9],
      'carbonifere',
      'descr',
    ],
    [
      'Gz1',
      'Moraines glaciaires tardi à post-würmiennes. Pléistocène sup.-Holocène',
      [2.58, 0],
      'quaternaire',
      'descr',
    ],
    [
      'Gz1',
      'Dépôts glaciaires (moraines) tardi-würmiens à historiques',
      WURM,
      'pleistocene',
      'descr',
    ],
  ])('%s %s', (notation, descr, bounds, unit, source) => {
    const age = descrAgeFor(notation, descr)
    expect([age?.ageStartMa, age?.ageEndMa]).toEqual(bounds)
    const { unit: found, source: from } = formationAge(notation, descr)
    expect(found?.key).toBe(unit)
    expect(from).toBe(source)
  })

  it('keeps an ante- mention read outside parentheses as the age label', () => {
    expect(
      descrAgeFor('Gx', 'Sédiments périglaciaire sablo-calcaires rubannés anté-Würm')?.label
    ).toBe('Anté-Würm')
  })
})
