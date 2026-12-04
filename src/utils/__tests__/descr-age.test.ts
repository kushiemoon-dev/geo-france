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
