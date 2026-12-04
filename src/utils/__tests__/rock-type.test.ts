import { describe, expect, it } from 'vitest'
import { isSedimentary, rockTypeOf } from '../rock-type.ts'

describe('rockTypeOf, real BD Charm-50 couples', () => {
  it('impact: Rochechouart and Chassenon breccias', () => {
    const descr =
      'Brèches polygéniques allochtones à matrice clastique sans verre (type Rochechouart)'
    expect(rockTypeOf('br1', descr)).toBe('impact')
    expect(
      rockTypeOf('br2', 'Brèches polygéniques allochtones à matrice clastique (type Chassenon)')
    ).toBe('impact')
    expect(rockTypeOf('x', "Brèche d'impact et suévite")).toBe('impact')
  })

  it('oceanique: serpentinites, ophiolitic metabasalts, pillow lavas', () => {
    expect(
      rockTypeOf(
        'Ù(c)',
        'Ensemble ultramafique : Serpentinites indifférenciées / Complexe ophiolitique'
      )
    ).toBe('oceanique')
    expect(
      rockTypeOf(
        'âS',
        'Métabasaltes schistosés, prasinites. Substratum ophiolitique. Malm ou Crétacé ?'
      )
    ).toBe('oceanique')
    expect(
      rockTypeOf(
        'dâpil',
        'Faciès de laves en coussins de métabasaltes spilitiques. Dévonien inférieur-moyen'
      )
    ).toBe('oceanique')
  })

  it('does not take "sans pillows" for a pillow lava', () => {
    expect(
      rockTypeOf(
        'bâL',
        'Basaltes (sans pillows) au sein des schistes briovériens (Formation de Callac)'
      )
    ).toBe('volcanique')
  })

  it('volcanique: basalt flows, trachy-andesites, rhyolites, volcanic tuffs', () => {
    expect(
      rockTypeOf(
        'eâ',
        "Coulées basaltiques démentelées in situ - formations volcaniques de l'Escandorgue et d'Agde (Plio-Quaternaire)"
      )
    ).toBe('volcanique')
    expect(
      rockTypeOf(
        'q4öáCP',
        'Volcanisme du Quaternaire récent de la Chaîne des Puys : Trachy-andésites (laves, cônes stromboliens)'
      )
    ).toBe('volcanique')
    expect(
      rockTypeOf('órb', 'Rhyolites +/- dacites, interstratifiées ou sommitales. Néopermien')
    ).toBe('volcanique')
    expect(
      rockTypeOf(
        'kótf',
        'Tufs, cinérites, ponces des complexes volcaniques cambriens (Écouves-Multonne-Les Coëvrons)'
      )
    ).toBe('volcanique')
    expect(rockTypeOf('2tf', 'Stratovolcan du Cantal - Tufs soudés (Mio-Pliocène)')).toBe(
      'volcanique'
    )
    expect(rockTypeOf('h5b(2)', 'Stéphanien moyen. Série blanche, tufs pyroclastiques')).toBe(
      'volcanique'
    )
  })

  it('plutonique: monzogranites, leucogranites, diorites, tonalites', () => {
    expect(
      rockTypeOf(
        'ã3CAF',
        'Monzogranites calco-alcalins (Flamanville, Barfleur, Fermanville, Saint-Vaast)(Varisque à pré-Varisque)'
      )
    ).toBe('plutonique')
    expect(
      rockTypeOf(
        'Lã',
        'Massif plutonique - Leucogranites alumineux à muscovite (Carbonifère supérieur)'
      )
    ).toBe('plutonique')
    expect(rockTypeOf('Lã5CS', '(méta)Trondhjémite de Douarnenez et tonalites subordonnées')).toBe(
      'plutonique'
    )
    expect(rockTypeOf('ëM(2)', 'Diorites micacées migmatitiques de Portsall - Age?')).toBe(
      'plutonique'
    )
  })

  it('metamorphique: orthogneiss, eclogites, micaschists, cornubianites, marbles', () => {
    expect(rockTypeOf('MæãCh', 'Formation de Champtoceaux, orthogneiss anatectiques')).toBe(
      'metamorphique'
    )
    expect(
      rockTypeOf('ræãT', 'Orthogneiss granitique de Trébeurden (2031 +36 / -28Ma) : Faciès rubané')
    ).toBe('metamorphique')
    expect(
      rockTypeOf(
        'ü',
        "Eclogites du Léon: éclogites à disthène (gabbro d'affinité tholéitique) - 439 +/- 12 Ma"
      )
    ).toBe('metamorphique')
    expect(
      rockTypeOf('ñW', "Micaschistes de l'Aber Wrac'h : unité des gneiss de Lesneven-Tréglonou")
    ).toBe('metamorphique')
    expect(rockTypeOf('d2-3S', 'Schistes à andalousite et cornéennes indifférenciées')).toBe(
      'metamorphique'
    )
    expect(rockTypeOf('MCmgO', "Unité des Sables-d'Olonne, marbres dolomitiques")).toBe(
      'metamorphique'
    )
    expect(
      rockTypeOf('ñcldBC', 'Micaschistes et gneiss albitiques à glaucophane, grenat et épidote')
    ).toBe('metamorphique')
  })

  it('does not take blue shales for glaucophane schists', () => {
    expect(
      rockTypeOf(
        'o4-5a',
        'Schistes de Postolonnec : Schistes bleus à nodules siliceux, argileux, phosphatés'
      )
    ).toBeNull()
  })

  it('null: spring tufa, travertine, limestone', () => {
    expect(rockTypeOf('³z', 'Tufs de source, travertins')).toBeNull()
    expect(rockTypeOf('³', 'Tufs et travertins')).toBeNull()
    expect(
      rockTypeOf('U', 'Tufs, travertins et brèches de pentes récents à actuels, localement anciens')
    ).toBeNull()
    expect(
      rockTypeOf('j5c-6aS', 'Calcaires graveleux plus ou moins crayeux, gréseux et marnes')
    ).toBeNull()
  })

  it('falls back on the raw notation byte when DESCR has no keyword', () => {
    expect(rockTypeOf('ã2', '')).toBe('plutonique')
    expect(rockTypeOf('æ', '')).toBe('metamorphique')
    expect(rockTypeOf('â', '')).toBe('volcanique')
    expect(rockTypeOf('j5', '')).toBeNull()
    expect(rockTypeOf('', '')).toBeNull()
  })
})

describe('rockTypeOf, rocks only cited in sedimentary formations', () => {
  it.each([
    ['o2a', 'Formation du Grès Armoricain: quartzites blanches, grès quartzitiques'],
    ['d3-6', 'Alternances de grès micacés fossilifères et de quartzites (Emsien supérieur)'],
    ['e5d', 'Argiles et conglomérats à galets de granite (Éocène)'],
    ['n6b-c', 'Flysch albien : brèches à éléments granito-gneissiques'],
    ['Eã', 'Éboulis de granite'],
    ['R', 'Arène granitique'],
    ['Cby', 'Dépôts de pentes liés aux reliefs de cornéennes'],
    ['j3', 'Formation de Lavelanet : calcaires'],
  ])('%s has no rock type', (notation, descr) => {
    expect(rockTypeOf(notation, descr)).toBeNull()
  })

  it('keeps a granite and a quartzite named as the rock itself', () => {
    expect(rockTypeOf('γ2', 'Granite à biotite')).toBe('plutonique')
    expect(rockTypeOf('ζ', 'Quartzites et micaschistes')).toBe('metamorphique')
    expect(rockTypeOf('x', 'Laves andésitiques')).toBe('volcanique')
  })

  it('uses the notation byte only as the first character', () => {
    expect(rockTypeOf('ã3CAF', '')).toBe('plutonique')
    expect(rockTypeOf('Eã', '')).toBeNull()
  })
})

describe('rockTypeOf, basanites, diatexites and leptynites', () => {
  it('classifies basanite and ankaramite as volcanic', () => {
    expect(rockTypeOf('x', 'Cantal/Suprabasaltique, Basanite indifférenciée')).toBe('volcanique')
    expect(rockTypeOf('x', 'Ankaramite')).toBe('volcanique')
  })

  it('classifies diatexites, anatexites and leptynites as metamorphic', () => {
    expect(rockTypeOf('x', 'Diatexites-anatexites à cordiérite-biotite')).toBe('metamorphique')
    expect(rockTypeOf('x', 'Complexe leptyno-amphibolique')).toBe('metamorphique')
  })

  it('keeps the current type of a migmatitic dome with granite', () => {
    expect(rockTypeOf('x', 'Dôme migmatitique du Velay. Granite monzonitique')).toBe(
      'metamorphique'
    )
  })
})

describe('isSedimentary', () => {
  it('recognises sedimentary wording', () => {
    expect(isSedimentary('Calcaires à silex')).toBe(true)
    expect(isSedimentary('Sables éoliens des Landes')).toBe(true)
    expect(isSedimentary('Alluvions récentes')).toBe(true)
  })

  it('does not take ice or unknown wording for sedimentary', () => {
    expect(isSedimentary('Glaciers et névés')).toBe(false)
    expect(isSedimentary('Roche inconnue')).toBe(false)
  })
})
