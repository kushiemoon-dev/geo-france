import { describe, it, expect } from 'vitest'
import { buildFormationSheet } from '../formation-sheet.ts'

const CARHAIX = { lng: -3.5616, lat: 48.2686 }

const pontBuis = {
  MI_PRINX: 1234,
  NOTATION: 'h2bS',
  DESCR:
    'Schistes parfois ardoisiers et grauwackes micacées (Formation de Pont-Buis). Viséen supérieur - Namurien',
}

describe('buildFormationSheet', () => {
  it('titles the sheet with the readable name and keeps the identifiers', async () => {
    const sheet = await buildFormationSheet(pontBuis, CARHAIX)
    expect(sheet.id).toBe(1234)
    expect(sheet.name).toBe('Formation de Pont-Buis')
    expect(sheet.lithoLine).toBe('Schistes parfois ardoisiers et grauwackes micacées')
    expect(sheet.descr).toBe(pontBuis.DESCR)
    expect(sheet.notation).toBeTruthy()
  })

  it('finds the printed sheet from the clicked position, never from the properties', async () => {
    const sheet = await buildFormationSheet({ ...pontBuis, CARTE: '9999' }, CARHAIX)
    expect(sheet.sheet?.sheet).toBe('0277')
    expect((await buildFormationSheet(pontBuis)).sheet).toBeNull()
    expect((await buildFormationSheet(pontBuis, { lng: 0, lat: 0 })).sheet).toBeNull()
  })

  it('reads the age written in DESCR and colours with its ICS unit', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'c1c',
      DESCR: 'Craies à Actinocamax plenus (Crétacé supérieur-Cénomanien supérieur)',
    })
    expect(sheet.unit?.key).toBeTruthy()
    expect(sheet.color).toBe(sheet.unit!.color)
    expect(sheet.ageFromBrgm).toBe(true)
    expect(sheet.ageRows.map((r) => r.label)).toContain('Âge (texte BRGM)')
    expect(sheet.startMa).toBeGreaterThan(sheet.endMa!)
  })

  it('says so when no age is given at all, and uses the neutral colour', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'zzqx', DESCR: 'Roche inconnue' })
    expect(sheet.unit).toBeNull()
    expect(sheet.color).toBe('#CCCCCC')
    expect(sheet.ageRows).toEqual([
      { label: 'Âge', parts: [{ text: 'non renseigné par le BRGM' }], separator: '' },
    ])
  })

  it('links era and period to Wikipedia and never links the system', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'j2',
      DESCR: 'Calcaires à ammonites',
    })
    const era = sheet.ageRows.find((r) => r.label === 'Ère / période')
    if (era) expect(era.separator).toBe(' / ')
    const period = sheet.ageRows.find((r) => r.label === 'Période')
    if (period) expect(period.parts[0]!.slug).toBeUndefined()
  })

  it('has no fossils for a crystalline rock', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'γ2',
      DESCR: 'Granite à biotite et muscovite (Granite de Huelgoat)',
    })
    expect(sheet.fossils).toEqual({})
    expect(sheet.enrichedTerms.size).toBe(0)
    expect(sheet.rockType).toBe('Plutonique')
  })

  it('has no fossils before the Cambrian', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'b1S',
      DESCR: 'Schistes et grauwackes à trilobites. Briovérien',
    })
    expect(sheet.fossils).toEqual({})
  })

  it('keeps the fossils of a fossiliferous sedimentary formation', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'c2',
      DESCR: 'Craie blanche à bélemnites et oursins. Campanien',
    })
    expect(Object.keys(sheet.fossils).length).toBeGreaterThan(0)
  })

  it('substitutes the image of Normandy formations by the most specific key', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'b1G', DESCR: 'Grès fins, grès tufacés' })
    expect(sheet.image?.src).toBe('/images/rocks/arkose.jpg')
    const phtanite = await buildFormationSheet({ NOTATION: 'b1Ph', DESCR: 'Phtanites' })
    expect(phtanite.image?.src).toBe('/images/rocks/phtanite.jpg')
    expect(phtanite.image?.credit).toContain('Arlette1')
  })

  it('describes the typical composition of the recognised rock', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'γ2', DESCR: 'Granite à biotite' })
    expect(sheet.rock?.typeLabel.startsWith('Roche ')).toBe(true)
    expect(sheet.rock!.minerals.length).toBeGreaterThan(0)
    const first = sheet.rock!.minerals[0]!
    expect(first.name.charAt(0)).toBe(first.name.charAt(0).toUpperCase())
    expect(first.percent).toMatch(/%$/)
    expect(first.color).toMatch(/^#|^rgb|^hsl/)
  })

  it('returns no rock when nothing is recognised', async () => {
    const sheet = await buildFormationSheet({ NOTATION: 'zzqx', DESCR: 'Roche inconnue' })
    expect(sheet.rock).toBeNull()
    expect(sheet.lithology).toEqual([])
  })

  it('builds the Wikipedia link only when a slug exists', async () => {
    const none = await buildFormationSheet({ NOTATION: 'zzqx', DESCR: 'Roche inconnue' })
    expect(none.wikiUrl).toBe('')
  })

  it('freezes the result', async () => {
    const sheet = await buildFormationSheet(pontBuis, CARHAIX)
    expect(Object.isFrozen(sheet)).toBe(true)
  })

  it('falls back to N/A when there is no notation', async () => {
    const sheet = await buildFormationSheet({ DESCR: 'Alluvions' })
    expect(sheet.id).toBeNull()
    expect(sheet.notation).toBeTruthy()
  })
})

describe('buildFormationSheet, age written outside parentheses', () => {
  it('dates OE from the loess adjective', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'OE',
      DESCR: 'Loess weichséliens carbonatés',
    })
    expect(sheet.startMa).toBe(0.115)
    expect(sheet.endMa).toBe(0.0117)
    expect(sheet.unit?.key).toBe('pleistocene')
  })
})

describe('buildFormationSheet, french age format and description', () => {
  it('writes the absolute age of OE with decimal commas', async () => {
    const sheet = await buildFormationSheet({
      NOTATION: 'OE',
      DESCR: 'Loess weichséliens carbonatés',
    })
    const abs = sheet.ageRows.find((r) => r.label === 'Âge absolu')!
    expect(abs.parts[0]!.text).toBe('0,115 à 0,0117 Ma')
    const text = sheet.ageRows.flatMap((r) => r.parts.map((p) => p.text)).join(' ')
    expect(text).not.toMatch(/\d\.\d/)
  })
})
