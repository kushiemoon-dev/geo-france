import { describe, expect, it } from 'vitest'
import { parseDescrAge, scanDescrAge } from '../descr-age.ts'
import { STRATI_TERMS } from '../strati-terms.ts'
import { SORTED_RULES } from '../geology-data.ts'

describe('parseDescrAge, real BD Charm-50 descriptions', () => {
  it('reads the most precise stage of a series-stage mention', () => {
    expect(
      parseDescrAge('Craies à Actinocamax plenus (Crétacé supérieur-Cénomanien supérieur)')
    ).toEqual({
      label: 'Crétacé supérieur-Cénomanien supérieur',
      ageStartMa: 100.5,
      ageEndMa: 93.9,
      ere: 'Mésozoïque',
      periode: 'Crétacé',
    })
  })

  it('ignores a qualifier chained with "à" after the stage', () => {
    const age = parseDescrAge(
      'Craies à Acanthoceras rhotomagense et Actinocamax plenus (Crétacé supérieur-Cénomanien moyen à supérieur)'
    )
    expect(age?.ageStartMa).toBe(100.5)
    expect(age?.ageEndMa).toBe(93.9)
  })

  it('reads a system alone', () => {
    const age = parseDescrAge('Argiles lacustres à Helix chaixi (Pliocène)')
    expect(age).toMatchObject({ ageStartMa: 5.33, ageEndMa: 2.58, periode: 'Néogène' })
  })

  it('reads the parenthesis even when glued to the text', () => {
    const age = parseDescrAge('Marnes de Bresse(Pliocène)')
    expect(age?.label).toBe('Pliocène')
  })

  it('reads a mention followed by a qualifier like "probable"', () => {
    const age = parseDescrAge('Alluvions fines (holocènes) recouvrant (Weichsélien probable)')
    expect(age).toMatchObject({ label: 'Weichsélien probable', ere: 'Cénozoïque' })
    expect(age?.ageEndMa).toBe(0.0117)
  })

  it('reads a Precambrian stage and uses an empty periode when none exists', () => {
    const age = parseDescrAge('Leptynites. Néoprotérozoïque III (Ediacarien)')
    expect(age).toMatchObject({ ere: 'Précambrien', periode: '', ageStartMa: 635, ageEndMa: 538.8 })
  })

  it('keeps the whole stage for a Briovérien sub-division', () => {
    const age = parseDescrAge('Schistes noirs - Briovérien sup. (Briovérien supérieur)')
    expect(age).toMatchObject({ periode: 'Briovérien', ageStartMa: 670, ageEndMa: 538.8 })
  })

  it('reads a series of the Paleoproterozoic', () => {
    const age = parseDescrAge(
      'Gneiss de Port-Béni (1790+19/-17 Ma). Paléoprotérozoïque (Orosirien)'
    )
    expect(age).toMatchObject({ ageStartMa: 2050, ageEndMa: 1800 })
  })

  it('reads a historical term with quotes', () => {
    const age = parseDescrAge('Filons de quartzite ("Dinantien")')
    expect(age).toMatchObject({ ere: 'Paléozoïque', periode: 'Carbonifère' })
  })

  it('covers both ends of a range of two stages', () => {
    const t = STRATI_TERMS
    const age = parseDescrAge('Grès (Llandeilo-Caradoc)')
    expect(age).toMatchObject({
      ageStartMa: t['llandeilo']!.ageStartMa,
      ageEndMa: t['caradoc']!.ageEndMa,
    })
  })

  it('covers the whole span of "à" and "-" ranges of stages and systems', () => {
    const t = STRATI_TERMS
    expect(parseDescrAge('Argile (Albien à Cénomanien)')).toMatchObject({
      label: 'Albien à Cénomanien',
      ageStartMa: t['albien']!.ageStartMa,
      ageEndMa: t['cenomanien']!.ageEndMa,
    })
    expect(parseDescrAge('Calcaire (Hettangien-Sinémurien)')).toMatchObject({
      ageStartMa: t['hettangien']!.ageStartMa,
      ageEndMa: t['sinemurien']!.ageEndMa,
    })
    expect(parseDescrAge('Sables (Pliocène à Quaternaire)')).toMatchObject({
      ageStartMa: t['pliocene']!.ageStartMa,
      ageEndMa: t['quaternaire']!.ageEndMa,
    })
  })

  it('gives no bounds when the mention offers alternatives with "ou"', () => {
    expect(parseDescrAge('Formation (Néogène ou Quaternaire)')).toEqual({
      label: 'Néogène ou Quaternaire',
    })
    expect(parseDescrAge('Gneiss (Protérozoïque supérieur ou Paléozoïque)')).toEqual({
      label: 'Protérozoïque supérieur ou Paléozoïque',
    })
  })

  it('handles the "Cambro-Ordovicien" compound word', () => {
    const age = parseDescrAge('Grès (Cambro-Ordovicien)')
    expect(age).toMatchObject({ ageStartMa: 538.8, ageEndMa: 443.8 })
  })

  it('handles a "?" and an abbreviated qualifier', () => {
    expect(parseDescrAge('Schistes (Cambrien ?)')?.periode).toBe('Cambrien')
    expect(parseDescrAge('Grès (Carbonifère sup.)')).toMatchObject({
      ageStartMa: 323.2,
      ageEndMa: 298.9,
    })
  })

  it('reads a stage followed by a radiometric date after a colon', () => {
    expect(parseDescrAge('Granites (Viséen-Namurien : 323 +/- 12 Ma)')).toMatchObject({
      ageStartMa: STRATI_TERMS['viseen']!.ageStartMa,
      ageEndMa: STRATI_TERMS['namurien']!.ageEndMa,
    })
    expect(parseDescrAge('Granites (7-9 Ma : Miocène)')).toMatchObject({ periode: 'Néogène' })
  })

  it('ignores an alternative hypothesis introduced by "ou"', () => {
    const age = parseDescrAge(
      'Andésites. Néoprotérozoïque III (Ediacarien) (ou Paléozoïque inférieur ?)'
    )
    expect(age?.label).toBe('Ediacarien')
  })

  it('returns only the label for a named orogeny without bounds', () => {
    expect(parseDescrAge('Granites (Varisque à pré-Varisque)')).toEqual({
      label: 'Varisque à pré-Varisque',
    })
  })

  it('returns only the label for a radiometric date', () => {
    expect(parseDescrAge('Migmatites (541 +/- 5 Ma)')).toEqual({ label: '541 +/- 5 Ma' })
  })

  it('returns null without parenthesis', () => {
    expect(parseDescrAge('Calcaires oolithiques à ammonites')).toBeNull()
  })

  it('returns null for an empty description', () => {
    expect(parseDescrAge('')).toBeNull()
  })

  it('returns null for a parenthesis without age', () => {
    expect(parseDescrAge('Alluvions (1)')).toBeNull()
    expect(parseDescrAge('Granite (granite de Flamanville)')).toBeNull()
    expect(parseDescrAge('Granite (U-Pb zn)')).toBeNull()
    expect(parseDescrAge('Altérites (ou Paléozoïque ?)')).toBeNull()
  })

  it('is case and accent insensitive', () => {
    expect(parseDescrAge('X (CRETACE SUPERIEUR)')).toMatchObject({ ageStartMa: 100.5 })
    expect(parseDescrAge('X (jurassique)')).toMatchObject({ periode: 'Jurassique' })
  })

  it('reads the first dated mention, not a later one', () => {
    expect(parseDescrAge('Schistes (Cambrien) recoupés par filons (Oligocène)')).toMatchObject({
      label: 'Cambrien',
      periode: 'Cambrien',
    })
  })

  it('skips a first parenthesis without age and reads the next one', () => {
    expect(parseDescrAge('Granite (à biotite) (Carbonifère)')).toMatchObject({
      label: 'Carbonifère',
      periode: 'Carbonifère',
    })
  })

  it('treats ";" as a separator and keeps the most precise term', () => {
    expect(parseDescrAge('Alluvions (Quaternaire; Holocène)')).toMatchObject({
      ageStartMa: 0.0117,
      ageEndMa: 0,
    })
  })

  it('does not return the shared table object', () => {
    const age = parseDescrAge('X (Jurassique)')
    expect(age).not.toBe(STRATI_TERMS['jurassique'])
  })
})

describe('STRATI_TERMS', () => {
  it('matches classifyNotation for every stage it knows', () => {
    const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    const stages = SORTED_RULES.map((r) => r.entry).filter(
      (e) => e.etage && e.ageStartMa !== undefined
    )
    expect(stages.length).toBeGreaterThan(20)
    for (const e of stages) {
      const term = STRATI_TERMS[norm(e.etage)]
      expect(term, e.etage).toBeDefined()
      expect(term!.ageStartMa, e.etage).toBe(e.ageStartMa)
      expect(term!.ageEndMa, e.etage).toBe(e.ageEndMa)
      expect(term!.ere, e.etage).toBe(e.ere)
      expect(term!.periode, e.etage).toBe(e.periode)
    }
  })

  it('uses the older bound first', () => {
    for (const [key, term] of Object.entries(STRATI_TERMS)) {
      expect(term.ageStartMa, key).toBeGreaterThan(term.ageEndMa)
    }
  })
})

describe('parseDescrAge, prefixed intervals', () => {
  it.each([
    ['Sables (Mio-Pliocène)', 23.03, 2.58],
    ['Argiles (Cambro-ordovicien)', 538.8, 443.8],
    ['Dépôts (Würm à Holocène)', 0.115, 0],
  ])('%s covers both ends', (descr, start, end) => {
    const age = parseDescrAge(descr)
    expect(age?.ageStartMa).toBeCloseTo(start, 2)
    expect(age?.ageEndMa).toBeCloseTo(end, 2)
  })
})

describe('scanDescrAge, stage names written outside parentheses', () => {
  it('reads an adjective written in the text', () => {
    expect(scanDescrAge('Loess weichséliens carbonatés')).toMatchObject({
      label: 'Weichséliens',
      ageStartMa: 0.115,
      ageEndMa: 0.0117,
    })
  })

  it('ignores a stage inside a cited element', () => {
    expect(scanDescrAge('Alluvions à galets de calcaires bathoniens')).toBeNull()
    expect(scanDescrAge('Altérites du crétacé sup. : argiles')).toBeNull()
  })

  it('reads a series with its abbreviated qualifier', () => {
    expect(scanDescrAge('Calcaires du crétacé sup.')).toMatchObject({
      ageStartMa: 100.5,
      ageEndMa: 66,
    })
  })

  it('reads Senonien, Tardiglaciaire and Holocène', () => {
    expect(scanDescrAge('Série sableuse du Bassin. Sénonien.')?.ageEndMa).toBe(66)
    expect(scanDescrAge('Sables éoliens (Tardiglaciaires)')?.ageStartMa).toBe(0.115)
    expect(scanDescrAge('Holocène : sables')?.ageEndMa).toBe(0)
  })

  it('drops indifferencie and basal qualifiers in parentheses', () => {
    expect(parseDescrAge('Limons (Pléistocène indifférencié)')?.ageStartMa).toBe(2.58)
    expect(parseDescrAge('Sables (Pléistocène basal)')?.ageStartMa).toBe(2.58)
  })

  it('returns null when nothing is recognised', () => {
    expect(scanDescrAge('Granite porphyroïde')).toBeNull()
  })
})

const bounds = (age: { ageStartMa?: number; ageEndMa?: number } | null) => [
  age?.ageStartMa,
  age?.ageEndMa,
]

describe('Alpine glacial adjectives', () => {
  it('dates Würm, Riss and Mindel adjectives outside parentheses', () => {
    expect(bounds(scanDescrAge('Dépôts lacustres würmiens'))).toEqual([0.115, 0.0117])
    expect(bounds(scanDescrAge('Argiles palustres würmiennes (?)'))).toEqual([0.115, 0.0117])
    expect(bounds(scanDescrAge('Plateau morainique (Annemasse, Archamps) - Würmien'))).toEqual([
      0.115, 0.0117,
    ])
    expect(bounds(scanDescrAge('Alluvions rissiennes'))).toEqual([0.347, 0.13])
    expect(bounds(scanDescrAge('Alluvions mindéliennes'))).toEqual([0.478, 0.424])
    expect(bounds(scanDescrAge('Alluvions mindeliens'))).toEqual([0.478, 0.424])
  })

  it('dates a glacial adjective in parentheses', () => {
    expect(bounds(parseDescrAge('Sables (würmiens)'))).toEqual([0.115, 0.0117])
  })

  it('does not read Rissiou, Layrisse or Günz', () => {
    expect(scanDescrAge('Éboulis du Rissiou')).toBeNull()
    expect(scanDescrAge('Alluvions de Layrisse')).toBeNull()
    expect(scanDescrAge('Günz : brèches')).toBeNull()
  })
})

describe('post-Würm is the Holocene', () => {
  it('keeps the prefix in the label', () => {
    expect(scanDescrAge('Dépôts post-wurmiens de lac et marais')).toEqual({
      label: 'Post-wurmiens',
      ageStartMa: 0.0117,
      ageEndMa: 0,
      ere: 'Cénozoïque',
      periode: 'Quaternaire',
    })
    expect(parseDescrAge('Tourbe (post-würmienne)')).toMatchObject({
      label: 'post-würmienne',
      ageStartMa: 0.0117,
      ageEndMa: 0,
    })
  })

  it('reads glued, spaced and hyphenated forms', () => {
    expect(bounds(scanDescrAge('Tufs, travertins, postwürmiens à récents'))).toEqual([0.0117, 0])
    expect(bounds(scanDescrAge('Post-Wûrm : tourbière'))).toEqual([0.0117, 0])
    expect(
      bounds(
        scanDescrAge('Alluvions fluviatiles post würmiennes et modernes : limons, sables et galets')
      )
    ).toEqual([0.0117, 0])
    expect(bounds(parseDescrAge('X (post-Würm)'))).toEqual([0.0117, 0])
  })

  it('covers Würm to post-Würm', () => {
    expect(
      bounds(
        scanDescrAge(
          'Dépots glaciaires (moraines) ancients (argiles, sables, galets, cailloux, blocs), localement à argiles dominantes - Würm à post-Würm'
        )
      )
    ).toEqual([0.115, 0])
    expect(bounds(parseDescrAge('Alluvions (Würm, post-Würm)'))).toEqual([0.115, 0])
  })

  it('leaves post before another term unchanged', () => {
    expect(scanDescrAge('Remplissages karstiques argilo-sableux post-saaliens')).toMatchObject({
      label: 'Saaliens',
      ageStartMa: 0.347,
      ageEndMa: 0.13,
    })
    const viseen = 'Roches filoniennes : Micro-alaskite porphyrique (Post Viséen)'
    expect(bounds(scanDescrAge(viseen))).toEqual([346.7, 330.9])
    expect(parseDescrAge(viseen)).toBeNull()
  })
})

describe('ante- and pre- give no age', () => {
  it('keeps the mention as a label without bounds', () => {
    expect(scanDescrAge('Sédiments périglaciaire sablo-calcaires rubannés anté-Würm')).toEqual({
      label: 'Anté-Würm',
    })
    expect(
      scanDescrAge('Série métamorphique ancienne (Massif du Grand-Paradis). Ante-Permien.')
    ).toEqual({ label: 'Ante-Permien' })
    expect(
      scanDescrAge(
        'Micaschistes, gneiss, amphibolites indifférenciés (Unité de Moûtiers). Ante Carbonifère'
      )
    ).toEqual({ label: 'Ante Carbonifère' })
    expect(scanDescrAge("Surface d'érosion fluviatile (ante-)rissienne")).toEqual({
      label: 'Ante-rissienne',
    })
    expect(scanDescrAge('Sables antéwürmiens')).toEqual({ label: 'Antéwürmiens' })
    expect(
      parseDescrAge('Ligne des klippes - Gneiss et conglomérats, mylonites - (Pré-dévonien ?)')
    ).toEqual({ label: 'Pré-dévonien ?' })
  })

  it('dates a mention from its other terms', () => {
    expect(
      bounds(
        parseDescrAge('Sables et galets marins (Quaternaire-Pléistocène inférieur-anté-Saalien)')
      )
    ).toEqual([2.58, 0.0117])
  })

  it('never splits pre from a glued word', () => {
    expect(scanDescrAge('Gneiss précambriens')).toBeNull()
  })
})

describe('repeated terms', () => {
  it('counts a term once', () => {
    expect(
      bounds(scanDescrAge('Moraines glaciaires tardi à post-würmiennes. Pléistocène sup.-Holocène'))
    ).toEqual([2.58, 0])
  })

  it('keeps only the recognised end of a range to an unknown word', () => {
    expect(
      bounds(scanDescrAge('Dépôts glaciaires (moraines) tardi-würmiens à historiques'))
    ).toEqual([0.115, 0.0117])
  })

  it('counts a synonym of a term already found once', () => {
    expect(bounds(scanDescrAge('Moraines würmiennes et post-würmiennes. Weichsélien'))).toEqual([
      0.115, 0,
    ])
  })
})

describe('prefixes inside a parenthesised mention', () => {
  it('reads a prefix after another word of the mention', () => {
    expect(parseDescrAge('Limons (parfois ante-rissiennes)')).toEqual({
      label: 'parfois ante-rissiennes',
    })
    expect(parseDescrAge('Gneiss rubané (socle anté-dévonien)')).toEqual({
      label: 'socle anté-dévonien',
    })
  })

  it('still reads the term written before the prefix', () => {
    expect(bounds(parseDescrAge('Argiles (Eocène ante-Priabonien - Oligocène)'))).toEqual([
      56, 23.03,
    ])
    expect(bounds(parseDescrAge('Filons (Carbonifère supérieur ante-Stephanien)'))).toEqual([
      323.2, 298.9,
    ])
  })

  it('gives no bounds to an alternative with a prefixed side', () => {
    expect(parseDescrAge('Sables (ante-Würm ou Würm)')).toEqual({ label: 'ante-Würm ou Würm' })
    expect(parseDescrAge('Sables (pré-Würm ou Riss)')).toEqual({ label: 'pré-Würm ou Riss' })
  })

  it('does not take a word before an opening parenthesis as a prefix', () => {
    expect(bounds(scanDescrAge('Grès de Pré (Cambrien)'))).toEqual([538.8, 485.4])
  })

  it('reads a glacial adjective with a qualifier', () => {
    expect(bounds(parseDescrAge('Alluvions (Rissien moyen)'))).toEqual([0.347, 0.13])
    expect(bounds(parseDescrAge('Alluvions (Würmien supérieur)'))).toEqual([0.115, 0.0117])
  })
})
