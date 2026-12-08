import { describe, it, expect, vi, beforeEach } from 'vitest'

const getEnrichedFossils = vi.fn()
vi.mock('../fossils-enriched.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../fossils-enriched.ts')>()
  return { ...actual, getEnrichedFossils: (...a: unknown[]) => getEnrichedFossils(...a) }
})

// Only the notice fossils (filtered by age) are under test: no fossils extracted from the text.
vi.mock('../geology-data.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../geology-data.ts')>()
  return { ...actual, extractFossils: () => ({}) }
})

import { buildFormationSheet } from '../formation-sheet.ts'

const terms = (fossils: Record<string, string[]>): string[] => Object.values(fossils).flat()

describe('fossils of a formation (age coherence with the BRGM sheet notices)', () => {
  beforeEach(() => getEnrichedFossils.mockReset())

  it('uses the age written in DESCR, not the notation, to filter notice fossils', async () => {
    getEnrichedFossils.mockResolvedValue({ ammonites: ['ammonite'], trilobites: ['trilobite'] })
    const sheet = await buildFormationSheet({
      NOTATION: 'j3',
      DESCR: 'Grès et calcaires à trilobites (Cambrien)',
    })
    expect(terms(sheet.fossils)).toContain('trilobite')
    expect(terms(sheet.fossils)).not.toContain('ammonite')
  })

  it('drops trilobites from a Cretaceous formation and keeps its rudists', async () => {
    getEnrichedFossils.mockResolvedValue({ trilobites: ['trilobite'], rudistes: ['rudiste'] })
    const sheet = await buildFormationSheet({
      NOTATION: 'n4',
      DESCR: 'Calcaires urgoniens à rudistes (Crétacé inférieur)',
    })
    expect(terms(sheet.fossils)).toContain('rudiste')
    expect(terms(sheet.fossils)).not.toContain('trilobite')
  })

  it('shows no fossils for a granite recognised by its DESCR, whatever the notation', async () => {
    getEnrichedFossils.mockResolvedValue({ ammonites: ['ammonite'] })
    const sheet = await buildFormationSheet({
      NOTATION: 'j3',
      DESCR: 'Monzogranites calco-alcalins',
    })
    expect(sheet.fossils).toEqual({})
  })

  it('shows no fossils for an impact breccia nor an oceanic rock', async () => {
    getEnrichedFossils.mockResolvedValue({ ammonites: ['ammonite'] })
    for (const descr of [
      'Brèches polygéniques (type Rochechouart)',
      'Serpentinites ophiolitiques',
    ]) {
      const sheet = await buildFormationSheet({ NOTATION: 'j3', DESCR: descr })
      expect(sheet.fossils, descr).toEqual({})
    }
  })

  it('looks the notices up with the raw notation while displaying the Greek one', async () => {
    getEnrichedFossils.mockResolvedValue({})
    const sheet = await buildFormationSheet({ NOTATION: 'ã3CAF', DESCR: 'Calcaires' })
    expect(sheet.notation).toBe('γ3CAF')
    expect(sheet.rawNotation).toBe('ã3CAF')
    expect(getEnrichedFossils).toHaveBeenCalledWith('', 'ã3CAF')
  })

  it('looks the notices up with the sheet found from the position', async () => {
    getEnrichedFossils.mockResolvedValue({})
    const sheet = await buildFormationSheet(
      { NOTATION: 'j3', DESCR: 'Calcaires' },
      { lng: -1.88, lat: 49.53 }
    )
    expect(sheet.sheet).not.toBeNull()
    expect(getEnrichedFossils).toHaveBeenCalledWith(sheet.sheet!.sheet, 'j3')
  })
})

describe('colour and age rows', () => {
  beforeEach(() => getEnrichedFossils.mockResolvedValue({}))

  it('colours like the map: the ICS unit of the age written in DESCR', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'j3', DESCR: 'Grès rouges (Permien)' })
    expect(sheet.color.toUpperCase()).toBe('#F04028')
  })

  it('links era and period apart, joined by a slash, and never links the system', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'j3', DESCR: 'Calcaires oolithiques' })
    const era = sheet.ageRows.find((r) => r.label === 'Ère / période')!
    expect(era.separator).toBe(' / ')
    expect(era.parts.every((p) => p.slug !== undefined)).toBe(true)
    const period = sheet.ageRows.find((r) => r.label === 'Période')
    if (period) {
      expect(period.separator).toBe(' – ')
      expect(period.parts[0]!.slug).toBeUndefined()
    }
  })

  it('says the age is deduced from the notation when DESCR gives none', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'j3', DESCR: 'Calcaires oolithiques' })
    expect(sheet.ageFromBrgm).toBe(false)
    const note = sheet.ageRows.find((r) => r.label === 'Remarque')
    expect(note?.parts[0]!.text).toBe('âge déduit de la notation BRGM')
  })

  it('reads era, absolute age and the BRGM wording from DESCR', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'c1c',
      DESCR: 'Craies à Actinocamax plenus (Crétacé supérieur-Cénomanien supérieur)',
    })
    const labels = sheet.ageRows.map((r) => r.label)
    expect(labels).toEqual(['Ère / période', 'Âge absolu', 'Âge (texte BRGM)'])
    expect(sheet.ageRows[1]!.parts[0]!.text).toBe('100,5 à 93,9 Ma')
    expect(sheet.ageRows[2]!.parts[0]!.text).toBe('Crétacé supérieur-Cénomanien supérieur')
    expect(sheet.ageFromBrgm).toBe(true)
  })
})

describe('age rows when DESCR gives an age without bounds', () => {
  const texts = (r: { parts: readonly { text: string }[] } | undefined) =>
    r?.parts.map((p) => p.text)

  it('shows only the BRGM wording when the notation has no age', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'ñæGP',
      DESCR: 'Série métamorphique ancienne (Massif du Grand-Paradis). Ante-Permien.',
    })
    expect(sheet.ageRows.map((r) => r.label)).toEqual(['Âge (texte BRGM)'])
    expect(texts(sheet.ageRows[0])).toEqual(['Ante-Permien'])
  })

  it('keeps the notation rows before an ante- mention', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'Gx',
      DESCR: 'Sédiments périglaciaire sablo-calcaires rubannés anté-Würm',
    })
    const labels = sheet.ageRows.map((r) => r.label)
    expect(texts(sheet.ageRows[0])).toEqual(['Cénozoïque', 'Quaternaire'])
    expect(labels[0]).toBe('Ère / période')
    expect(labels).toContain('Remarque')
    expect(labels.at(-1)).toBe('Âge (texte BRGM)')
    expect(texts(sheet.ageRows.at(-1))).toEqual(['Anté-Würm'])
  })

  it('keeps the notation rows before an orogeny', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'h2', DESCR: 'Granites (Varisque)' })
    const labels = sheet.ageRows.map((r) => r.label)
    expect(labels[0]).toBe('Ère / période')
    expect(labels).toContain('Remarque')
    expect(labels.at(-1)).toBe('Âge (texte BRGM)')
    expect(texts(sheet.ageRows.at(-1))).toEqual(['Varisque'])
  })

  it('dates a post-Würm formation as Holocene', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'Ly',
      DESCR: 'Dépôts post-wurmiens de lac et marais',
    })
    expect(sheet.ageRows.map((r) => [r.label, texts(r)])).toEqual([
      ['Ère / période', ['Cénozoïque', 'Quaternaire']],
      ['Âge absolu', ['0,0117 à 0 Ma']],
      ['Âge (texte BRGM)', ['Post-wurmiens']],
    ])
    expect(sheet.unit?.key).toBe('holocene')
  })
})
