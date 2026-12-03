import { describe, it, expect } from 'vitest'
import {
  getRockInfo,
  hasUsableImage,
  getMineralInfo,
  getMineralBarColor,
  displayRockType,
  displayRockOrigin,
  FORMATION_IMAGE_OVERRIDES,
} from '../mineral-data.ts'

describe('getRockInfo', () => {
  it('retourne les infos pour une roche connue', () => {
    const info = getRockInfo('granite')
    expect(info).toBeDefined()
    expect(info?.type).toBe('magmatique')
  })

  it('est insensible à la casse', () => {
    expect(getRockInfo('Granite')).toEqual(getRockInfo('granite'))
  })

  it('retourne undefined pour une roche inconnue', () => {
    expect(getRockInfo('roche_inexistante_xyz')).toBeUndefined()
  })

  it('calcaire est en quarantaine (photo de grotte non représentative)', () => {
    expect(getRockInfo('calcaire')?.imageStatus).toBe('quarantined')
  })
})

describe('photos of loose and brecciated rocks', () => {
  it('shows a real loess sample for the limon, not a glacial lake', () => {
    const info = getRockInfo('limon')!
    expect(info.image).toBe('/images/rocks/limon-loess.jpg')
    expect(info.imageSource?.title).toBe('File:Löss 1.jpg')
    expect(info.imageSource?.license).toBe('CC BY-SA 4.0')
    expect(info.imageSource?.title).not.toMatch(/Peyto|RockFlour/)
  })

  it('shows a terrestrial breccia for the brèche, not a lunar sample', () => {
    const info = getRockInfo('breche')!
    expect(info.image).toBe('/images/rocks/breche-pyrenees.jpg')
    expect(info.imageSource?.title).toMatch(/Pyrenees/)
    expect(info.imageSource?.author).toBe('James St. John')
    expect(info.imageSource?.title).not.toMatch(/Lunar/i)
  })

  it('uses new file names: the old ones are cached for a year by visitors', () => {
    expect(getRockInfo('limon')!.image).not.toBe('/images/rocks/limon.jpg')
    expect(getRockInfo('breche')!.image).not.toBe('/images/rocks/breche.jpg')
  })
})

describe('hasUsableImage', () => {
  it('retourne false si info undefined', () => {
    expect(hasUsableImage(undefined)).toBe(false)
  })

  it("retourne false si pas d'image", () => {
    expect(hasUsableImage({ type: 'test', origin: 'test', minerals: [] })).toBe(false)
  })

  it('retourne false si imageStatus quarantined', () => {
    expect(
      hasUsableImage({
        type: 'test',
        origin: 'test',
        minerals: [],
        image: '/foo.jpg',
        imageStatus: 'quarantined',
      })
    ).toBe(false)
  })

  it('retourne true si image présente et non quarantinée', () => {
    expect(hasUsableImage({ type: 'test', origin: 'test', minerals: [], image: '/foo.jpg' })).toBe(
      true
    )
  })
})

describe('getMineralInfo', () => {
  it('retourne les infos pour la calcite', () => {
    const info = getMineralInfo('calcite')
    expect(info?.formula).toContain('CaCO')
  })

  it('supporte les alias accentués', () => {
    expect(getMineralInfo('disthène')).toEqual(getMineralInfo('disthene'))
  })
})

describe('FORMATION_IMAGE_OVERRIDES', () => {
  it('b1S est défini et possède une image', () => {
    expect(FORMATION_IMAGE_OVERRIDES['b1S']).toBeDefined()
    expect(FORMATION_IMAGE_OVERRIDES['b1S']!.image).toBeTruthy()
  })

  it('b1S utilise une image schiste (distincte de b1 micaschiste)', () => {
    expect(FORMATION_IMAGE_OVERRIDES['b1S']!.image).not.toBe(FORMATION_IMAGE_OVERRIDES['b1']!.image)
  })

  it('b2 est mappé vers grauwacke', () => {
    expect(FORMATION_IMAGE_OVERRIDES['b2']!.image).toContain('grauwacke')
  })

  it("les clés sont dans l'ordre spécificité décroissante : b1Ph avant b1S avant b1", () => {
    const keys = Object.keys(FORMATION_IMAGE_OVERRIDES)
    const idxPh = keys.indexOf('b1Ph')
    const idxS = keys.indexOf('b1S')
    const idxB1 = keys.indexOf('b1')
    expect(idxPh).toBeLessThan(idxS)
    expect(idxS).toBeLessThan(idxB1)
  })

  it('b1G est défini et distinct de b1 (grès détritique, pas micaschiste métamorphique)', () => {
    expect(FORMATION_IMAGE_OVERRIDES['b1G']).toBeDefined()
    expect(FORMATION_IMAGE_OVERRIDES['b1G']!.image).not.toBe(FORMATION_IMAGE_OVERRIDES['b1']!.image)
  })

  it('b2G est défini et mappé vers grauwacke (cohérent avec b2)', () => {
    expect(FORMATION_IMAGE_OVERRIDES['b2G']).toBeDefined()
    expect(FORMATION_IMAGE_OVERRIDES['b2G']!.image).toContain('grauwacke')
  })

  it("b1G avant b1, b2G avant b2 (startsWith('b1') matcherait b1G sinon)", () => {
    const keys = Object.keys(FORMATION_IMAGE_OVERRIDES)
    expect(keys.indexOf('b1G')).toBeLessThan(keys.indexOf('b1'))
    expect(keys.indexOf('b2G')).toBeLessThan(keys.indexOf('b2'))
  })
})

describe('minéraux des roches magmatiques', () => {
  it('le granite distingue le feldspath potassique du plagioclase', () => {
    const names = getRockInfo('granite')!.minerals.map((m) => m.name)
    expect(names).toContain('feldspath potassique')
    expect(names).toContain('plagioclase')
    expect(names).not.toContain('feldspath')
    expect(getMineralInfo('feldspath potassique')?.formula).toBe('KAlSi\u2083O\u2088')
    expect(getMineralBarColor('feldspath potassique')).toBe(getMineralBarColor('feldspath'))
  })

  it('une roche détritique sans plagioclase garde le feldspath générique', () => {
    const names = getRockInfo('arkose')!.minerals.map((m) => m.name)
    expect(names).toContain('feldspath')
  })

  it("les granites calco-alcalins ont de la hornblende, pas l'amphibole générique", () => {
    for (const rock of ['granite', 'granodiorite']) {
      const names = getRockInfo(rock)!.minerals.map((m) => m.name)
      expect(names, rock).toContain('hornblende')
      expect(names, rock).not.toContain('amphibole')
    }
    const hornblende = getMineralInfo('hornblende')
    expect(hornblende?.formula).toContain('Ca\u2082')
    expect(hornblende?.formula).toContain('Al')
    expect(getMineralBarColor('hornblende')).not.toBe('#888')
  })
})

describe('libellés affichés accentués', () => {
  it('accentue les faciès et textures', () => {
    expect(getRockInfo('granite')!.facies).toBe('Granite à biotite dominant, calco-alcalin')
    expect(getRockInfo('granite')!.texture).toBe('Grenue, grain moyen, parfois porphyroïde')
  })

  it('garde la valeur logique du type et de la clé', () => {
    expect(getRockInfo('schiste')!.type).toBe('metamorphique')
    expect(getRockInfo('granite')!.type).toBe('magmatique')
    expect(getRockInfo('grès')).toBe(getRockInfo('gres'))
  })

  it('affiche les types et origines accentués sans changer les valeurs', () => {
    expect(displayRockType('metamorphique')).toBe('métamorphique')
    expect(displayRockType('sedimentaire')).toBe('sédimentaire')
    expect(displayRockType('magmatique')).toBe('magmatique')
    expect(displayRockOrigin('detritique')).toBe('détritique')
    expect(displayRockOrigin('haute pression')).toBe('haute pression')
  })

  it('laisse passer une valeur inconnue telle quelle', () => {
    expect(displayRockType('autre')).toBe('autre')
    expect(displayRockOrigin('autre')).toBe('autre')
  })
})
