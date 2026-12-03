// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { extractLithology, extractFossils, classifyNotation } from '../../utils/geology-data.ts'
import { getEnrichedFossils } from '../../utils/fossils-enriched.ts'
import { getRockInfo } from '../../utils/mineral-data.ts'
import { SHEETS } from '../../config/notices.ts'
import { findSheetAtPoint } from '../../utils/sheet-at-point.ts'

// Default classification: fossiliferous sedimentary formation (Jurassic),
// except notation 'b*' (Briovérien/Precambrian), 'cristallin*' (Roches cristallines),
// 'cambrien*' or 'cretace*' (ages used to test filterFossilsByAge);
// overridable per test via mockReturnValueOnce. filterFossilsByAge, mergeFossils,
// and SORTED_RULES stay the real implementation (importOriginal): they're what
// we want to exercise, not stand-ins.
vi.mock('../../utils/geology-data.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/geology-data.ts')>()
  return {
    ...actual,
    classifyNotation: vi.fn((n: string) => {
      if (n.startsWith('b')) {
        return {
          ere: 'Precambrien',
          periode: 'Brioverien',
          systeme: '',
          etage: '',
          color: '#ccc',
          ageStartMa: 670,
          ageEndMa: 538.8,
          summary: 'Test formation',
          wikiSlug: undefined,
        }
      }
      if (n.startsWith('cristallin')) {
        return {
          ere: '',
          periode: 'Roches cristallines',
          systeme: '',
          etage: '',
          color: '#ccc',
          summary: 'Test formation',
          wikiSlug: undefined,
        }
      }
      if (n.startsWith('cambrien')) {
        return {
          ere: 'Paleozoique',
          periode: 'Cambrien',
          systeme: '',
          etage: '',
          color: '#ccc',
          ageStartMa: 538.8,
          ageEndMa: 485.4,
          summary: 'Test formation',
          wikiSlug: undefined,
        }
      }
      if (n.startsWith('cretace')) {
        return {
          ere: 'Mesozoique',
          periode: 'Cretace',
          systeme: '',
          etage: '',
          color: '#ccc',
          ageStartMa: 145.0,
          ageEndMa: 66.0,
          summary: 'Test formation',
          wikiSlug: undefined,
        }
      }
      return {
        ere: 'Mesozoique',
        periode: 'Jurassique',
        systeme: '',
        etage: '',
        color: '#ccc',
        ageStartMa: 201,
        ageEndMa: 145,
        summary: 'Test formation',
        wikiSlug: undefined,
      }
    }),
    extractLithology: vi.fn(() => []),
    extractFossils: vi.fn(() => ({ ammonites: ['ammonite'] })),
  }
})

vi.mock('../../utils/fossils-enriched.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/fossils-enriched.ts')>()
  return {
    ...actual,
    getEnrichedFossils: vi.fn(() => Promise.resolve({ ammonites: ['ammonite'] })),
    prefetchEnrichedFossils: vi.fn(),
  }
})

vi.mock('../../utils/mineral-data.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../utils/mineral-data.ts')>()
  return {
    getMineralInfo: vi.fn(() => undefined),
    getMineralBarColor: vi.fn(() => '#888'),
    getRockInfo: vi.fn(() => undefined),
    hasUsableImage: vi.fn(() => false),
    displayRockType: actual.displayRockType,
    displayRockOrigin: actual.displayRockOrigin,
    FORMATION_IMAGE_OVERRIDES: {
      b1Ph: { image: 'test-image.jpg' },
      b1S: { image: 'test-image.jpg' },
      b1: { image: 'test-image.jpg' },
      b2: { image: 'test-image.jpg' },
    },
  }
})

vi.mock('../../core/events.ts', () => ({
  bus: { on: vi.fn(), emit: vi.fn(), off: vi.fn() },
}))

vi.mock('../../core/state.ts', () => ({
  store: {
    getState: vi.fn(() => ({
      mode: 'national',
      regionId: 'bretagne',
      layers: {},
      detailOpen: false,
      loading: false,
    })),
    setState: vi.fn(),
    subscribe: vi.fn(() => vi.fn()),
  },
}))

// The content renders after dynamic imports (notices catalogue, mineral data):
// wait until the loading skeleton is replaced instead of a fixed delay.
function panelReady(): Promise<void> {
  return vi.waitFor(() => {
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    expect(panel!.querySelector('.detail-panel-loading')).toBeNull()
  })
}

describe('detail-panel — filtrage fossiles Précambrien', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    // detail-panel.ts keeps a module-level singleton (panelEl) attached to the
    // previous DOM; without a reset, tests after the first one find a detached
    // node and querySelector('.detail-panel') fails silently.
    vi.resetModules()
  })

  it('ne rend PAS la section Fossiles pour une formation Briovérienne (b1Ph)', async () => {
    const { openDetailPanel } = await import('../detail-panel.ts')
    const feature = {
      properties: {
        NOTATION: 'b1Ph',
        DESCR: 'Siltites et argilites lustrées',
      },
    }
    openDetailPanel(feature as never)
    // Wait for the async renderDetailContent promise to resolve and update the DOM
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    expect(panel!.innerHTML).not.toContain('Fossiles')
    expect(panel!.innerHTML).not.toContain('fossil-group')
  })

  it('ne rend PAS la section Fossiles pour une roche cristalline (granodiorite cadomienne, ere non-Precambrien)', async () => {
    const { openDetailPanel } = await import('../detail-panel.ts')
    // Real reported case: "Granodiorites cadomiennes à biotite et cordiérite";
    // classifies as 'Roches cristallines' with ere:'' (NOT 'Precambrien'), so
    // only the isCrystallineNotation guard (periode) must block the fossils.
    const feature = {
      properties: {
        NOTATION: 'cristallinÈæ',
        DESCR: 'Granodiorites cadomiennes à biotite et cordiérite',
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    expect(panel!.innerHTML).not.toContain('Fossiles')
    expect(panel!.innerHTML).not.toContain('fossil-group')
  })

  it('ne rend PAS la section Fossiles pour une lithologie métamorphique (schiste), même à âge non-Précambrien', async () => {
    vi.mocked(extractLithology).mockReturnValueOnce(['schiste'])
    vi.mocked(getRockInfo).mockReturnValueOnce({ type: 'metamorphique' } as never)
    const { openDetailPanel } = await import('../detail-panel.ts')
    // Real reported case: "Schistes d'Urville"; non-Precambrian age but a
    // metamorphic rock, must be blocked by the lithology guard (hasCrystallineLitho).
    const feature = {
      properties: {
        NOTATION: 'k1',
        DESCR: "Schistes d'Urville",
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    expect(panel!.innerHTML).not.toContain('Fossiles')
    expect(panel!.innerHTML).not.toContain('fossil-group')
  })

  it('affiche la section Fossiles pour une formation sédimentaire fossilifère (non-régression)', async () => {
    vi.mocked(extractLithology).mockReturnValueOnce(['calcaire'])
    vi.mocked(getRockInfo).mockReturnValueOnce({ type: 'sedimentaire' } as never)
    const { openDetailPanel } = await import('../detail-panel.ts')
    const feature = {
      properties: {
        NOTATION: 'j3',
        DESCR: 'Calcaires oolithiques à ammonites',
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    expect(panel!.innerHTML).toContain('Fossiles')
    expect(panel!.innerHTML).toContain('fossil-group')
  })

  it("filtre les fossiles avec l'âge du DESCR quand il est daté (Cambrien malgré une notation jurassique)", async () => {
    vi.mocked(extractFossils).mockReturnValueOnce({})
    vi.mocked(getEnrichedFossils).mockResolvedValueOnce({
      ammonites: ['ammonite'],
      trilobites: ['trilobite'],
    })
    const { openDetailPanel } = await import('../detail-panel.ts')
    openDetailPanel({
      properties: { NOTATION: 'j3', DESCR: 'Grès et schistes à trilobites (Cambrien)' },
    } as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')!
    expect(panel.innerHTML).toContain('trilobite')
    expect(panel.innerHTML).not.toContain('ammonite')
  })

  it('ne rend PAS la section Fossiles pour un granite reconnu par son DESCR, sans notation cristalline', async () => {
    const { openDetailPanel } = await import('../detail-panel.ts')
    openDetailPanel({
      properties: { NOTATION: 'j3', DESCR: 'Monzogranites calco-alcalins' },
    } as never)
    await panelReady()
    expect(document.querySelector('.detail-panel')!.innerHTML).not.toContain('Fossiles')
  })

  it("colore la barre d'âge comme la carte, par l'unité d'âge du DESCR", async () => {
    const { openDetailPanel } = await import('../detail-panel.ts')
    openDetailPanel({ properties: { NOTATION: 'j3', DESCR: 'Grès rouges (Permien)' } } as never)
    await panelReady()
    const bar = document.querySelector<HTMLElement>('.popup-age-bar')!
    expect(bar.getAttribute('style')?.toUpperCase()).toContain('#F04028')
  })

  it('ne rend PAS la section Fossiles pour un impact ni une roche océanique', async () => {
    for (const descr of [
      'Brèches polygéniques (type Rochechouart)',
      'Serpentinites ophiolitiques',
    ]) {
      document.body.innerHTML = '<div id="map"></div>'
      vi.resetModules()
      const { openDetailPanel: open } = await import('../detail-panel.ts')
      open({ properties: { NOTATION: 'j3', DESCR: descr } } as never)
      await panelReady()
      expect(document.querySelector('.detail-panel')!.innerHTML, descr).not.toContain('Fossiles')
    }
  })

  it('filtre les ammonites (bleeding feuille BRGM) sur une formation cambrienne, garde les trilobites', async () => {
    vi.mocked(extractFossils).mockReturnValueOnce({})
    vi.mocked(getEnrichedFossils).mockResolvedValueOnce({
      ammonites: ['ammonite'],
      trilobites: ['trilobite'],
    })
    const { openDetailPanel } = await import('../detail-panel.ts')
    const feature = {
      properties: {
        NOTATION: 'cambrienK1',
        DESCR: 'Grès et schistes à trilobites',
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    expect(panel!.innerHTML).toContain('trilobite')
    expect(panel!.innerHTML).not.toContain('ammonite')
  })

  it('filtre les trilobites (bleeding feuille BRGM) sur une formation crétacée, garde les rudistes', async () => {
    vi.mocked(extractFossils).mockReturnValueOnce({})
    vi.mocked(getEnrichedFossils).mockResolvedValueOnce({
      trilobites: ['trilobite'],
      rudistes: ['rudiste'],
    })
    const { openDetailPanel } = await import('../detail-panel.ts')
    const feature = {
      properties: {
        NOTATION: 'cretaceN1',
        DESCR: 'Calcaires urgoniens à rudistes',
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    expect(panel!.innerHTML).toContain('rudiste')
    expect(panel!.innerHTML).not.toContain('trilobite')
  })
})

describe('detail-panel — liens Wikipédia ère/période/étage', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
  })

  it('rend ère ET période comme liens Wikipédia distincts, séparateur " / " préservé', async () => {
    // Default classifyNotation mock: ere:'Mesozoique', periode:'Jurassique'; both
    // have real entries in ERE_WIKI_SLUGS/PERIODE_WIKI_SLUGS (confirmed in geology-data.ts).
    const { openDetailPanel } = await import('../detail-panel.ts')
    const feature = {
      properties: {
        NOTATION: 'j3',
        DESCR: 'Calcaires oolithiques à ammonites',
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    const ereSlug = encodeURIComponent('Mésozoïque')
    const periodeSlug = encodeURIComponent('Jurassique')
    expect(panel!.innerHTML).toContain(
      `<span class="detail-row-value"><a href="https://fr.wikipedia.org/wiki/${ereSlug}" target="_blank" rel="noopener noreferrer">Mesozoique</a> / <a href="https://fr.wikipedia.org/wiki/${periodeSlug}" target="_blank" rel="noopener noreferrer">Jurassique</a></span>`
    )
  })

  it('ne rend PAS en lien une période sans entrée dans PERIODE_WIKI_SLUGS (Indetermine), garde ère en lien', async () => {
    // 'Indetermine' is the real FALLBACK periode value in geology-data.ts and has
    // no PERIODE_WIKI_SLUGS entry; confirmed absent from the table.
    // Importing detail-panel.ts (fresh, post-resetModules) transitively imports
    // map/region-manager.ts -> map/styles.ts, whose top-level geologyFillLayer
    // constant calls buildColorExpression(), which calls classifyNotation('b')
    // once as a side effect. Consume that call first so our override below
    // lands on the real classifyNotation(notation) call in renderDetailContent.
    vi.mocked(classifyNotation).mockReturnValueOnce({
      ere: 'Precambrien',
      periode: 'Brioverien',
      systeme: '',
      etage: '',
      color: '#ccc',
    })
    vi.mocked(classifyNotation).mockReturnValueOnce({
      ere: 'Paleozoique',
      periode: 'Indetermine',
      systeme: '',
      etage: '',
      color: '#ccc',
      ageStartMa: 538.8,
      ageEndMa: 251.9,
      summary: 'Test formation',
      wikiSlug: undefined,
    })
    const { openDetailPanel } = await import('../detail-panel.ts')
    const feature = {
      properties: {
        NOTATION: 'x1',
        DESCR: 'Formation indéterminée',
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    const ereSlug = encodeURIComponent('Paléozoïque')
    expect(panel!.innerHTML).toContain(
      `<span class="detail-row-value"><a href="https://fr.wikipedia.org/wiki/${ereSlug}" target="_blank" rel="noopener noreferrer">Paleozoique</a> / Indetermine</span>`
    )
    expect(panel!.innerHTML).not.toContain('>Indetermine</a>')
  })

  it('ne rend JAMAIS geo.systeme comme lien, même avec un étage à slug valide ; séparateur " – " préservé', async () => {
    // See comment in the previous test: consume the classifyNotation('b') side
    // effect from importing detail-panel.ts (via map/region-manager.ts ->
    // map/styles.ts -> utils/colors.ts) before queuing our real override.
    vi.mocked(classifyNotation).mockReturnValueOnce({
      ere: 'Precambrien',
      periode: 'Brioverien',
      systeme: '',
      etage: '',
      color: '#ccc',
    })
    vi.mocked(classifyNotation).mockReturnValueOnce({
      ere: 'Mesozoique',
      periode: 'Jurassique',
      systeme: 'Jur. inf. (Lias)',
      etage: 'Sinemurien',
      color: '#ccc',
      ageStartMa: 199.3,
      ageEndMa: 190.8,
      summary: 'Test formation',
      wikiSlug: undefined,
    })
    const { openDetailPanel } = await import('../detail-panel.ts')
    const feature = {
      properties: {
        NOTATION: 'l2',
        DESCR: 'Calcaires à gryphées',
      },
    }
    openDetailPanel(feature as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')
    expect(panel).not.toBeNull()
    const etageSlug = encodeURIComponent('Sinémurien')
    expect(panel!.innerHTML).toContain(
      `<span class="detail-row-value">Jur. inf. (Lias) – <a href="https://fr.wikipedia.org/wiki/${etageSlug}" target="_blank" rel="noopener noreferrer">Sinemurien</a></span>`
    )
    expect(panel!.innerHTML).not.toContain('>Jur. inf. (Lias)</a>')
  })
})

const FLAMANVILLE = { lng: -1.88, lat: 49.53 }

async function renderPanel(
  properties: Record<string, unknown>,
  lngLat?: { lng: number; lat: number }
): Promise<string> {
  const { openDetailPanel } = await import('../detail-panel.ts')
  openDetailPanel({ properties } as never, undefined, lngLat)
  await panelReady()
  const panel = document.querySelector('.detail-panel')
  expect(panel).not.toBeNull()
  return panel!.innerHTML
}

describe('detail-panel, notation affichée et feuille par position', () => {
  const sheet = findSheetAtPoint(SHEETS, FLAMANVILLE.lng, FLAMANVILLE.lat)!

  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
    vi.mocked(getEnrichedFossils).mockClear()
    vi.mocked(classifyNotation).mockClear()
  })

  it('affiche la notation en grec mais classe sur la notation brute', async () => {
    const html = await renderPanel({ NOTATION: 'ã3CAF', DESCR: 'Calcaires' })
    expect(html).toContain('γ3CAF')
    expect(html).not.toContain('ã3CAF')
    expect(classifyNotation).toHaveBeenCalledWith('ã3CAF')
    expect(getEnrichedFossils).toHaveBeenCalledWith('', 'ã3CAF')
  })

  it('prend la feuille de la position cliquée, jamais de CARTE', async () => {
    const html = await renderPanel(
      { NOTATION: 'j3', DESCR: 'Calcaires', CARTE: '2324' },
      FLAMANVILLE
    )
    expect(html).toContain(`feuille ${sheet.sheet} ↗`)
    expect(html).toContain(`href="${sheet.url}"`)
    expect(html).not.toContain('0324')
    expect(html).not.toContain('2324')
    expect(getEnrichedFossils).toHaveBeenCalledWith(sheet.sheet, 'j3')
  })

  it('ne mentionne aucune feuille sans position', async () => {
    const html = await renderPanel({ NOTATION: 'j3', DESCR: 'Calcaires', CARTE: '0123' })
    expect(html).not.toContain('feuille')
    expect(html).not.toContain('Notice de la feuille')
  })

  it('ne mentionne aucune feuille quand la position tombe hors catalogue', async () => {
    const html = await renderPanel({ NOTATION: 'j3', DESCR: 'Calcaires' }, { lng: 100, lat: 0 })
    expect(html).not.toContain('feuille')
  })

  it('propose la notice PDF de la feuille, même hors de la région courante, et plus le lien InfoTerre générique', async () => {
    // store.regionId is 'bretagne'; Flamanville is in another region.
    expect(sheet.regions).not.toContain('bretagne')
    const html = await renderPanel({ NOTATION: 'j3', DESCR: 'Calcaires' }, FLAMANVILLE)
    expect(html).toContain(`Notice de la feuille ${sheet.sheet} (PDF BRGM)`)
    expect(html).toContain(
      `<a href="${sheet.url}" target="_blank" rel="noopener noreferrer">Notice de la feuille`
    )
    expect(html).not.toContain('MainTileForward')
    expect(html).not.toContain('InfoTerre')
  })

  it('affiche DESCR échappé sur la ligne Formation', async () => {
    const html = await renderPanel({ NOTATION: 'j3', DESCR: 'Argiles <b>grises</b> & sables' })
    expect(html).toContain(
      '<span class="detail-row-label">Formation</span><span class="detail-row-value">Argiles &lt;b&gt;grises&lt;/b&gt; &amp; sables</span>'
    )
    expect(html).not.toContain('<b>grises</b>')
  })
})

describe('detail-panel, âge issu de DESCR', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
  })

  it("lit l'âge dans DESCR : ère, âge absolu et mention BRGM", async () => {
    const html = await renderPanel({
      NOTATION: 'c1c',
      DESCR: 'Craies à Actinocamax plenus (Crétacé supérieur-Cénomanien supérieur)',
    })
    expect(html).toContain('Mesozoique')
    expect(html).toContain('Cretace')
    expect(html).toContain('<span class="detail-row-value">100.5 – 93.9 Ma</span>')
    expect(html).toContain('Âge (texte BRGM)')
    expect(html).toContain('Crétacé supérieur-Cénomanien supérieur</span>')
    expect(html).not.toContain('âge déduit de la notation BRGM')
    // The mocked classification of 'c1c' is Jurassic: it must not leak in.
    expect(html).not.toContain('Jurassique')
  })

  it('échappe la mention BRGM', async () => {
    const html = await renderPanel({ NOTATION: 'c1c', DESCR: 'X (Varisque <i>à</i> pré-Varisque)' })
    expect(html).toContain('Âge (texte BRGM)')
    expect(html).toContain('Varisque &lt;i&gt;à&lt;/i&gt; pré-Varisque')
    expect(html).not.toContain('<i>')
  })

  it("affiche seulement la mention BRGM quand elle n'a pas de bornes", async () => {
    const html = await renderPanel({ NOTATION: 'j3', DESCR: 'Granites (Varisque à pré-Varisque)' })
    expect(html).toContain('Âge (texte BRGM)')
    expect(html).toContain('Varisque à pré-Varisque')
    expect(html).not.toContain('Âge absolu')
    expect(html).not.toContain('Ère géologique')
    expect(html).not.toContain('âge déduit de la notation BRGM')
  })

  it("retombe sur la notation en le disant quand DESCR ne donne pas d'âge", async () => {
    const html = await renderPanel({ NOTATION: 'j3', DESCR: 'Calcaires oolithiques' })
    expect(html).toContain('Mesozoique')
    expect(html).toContain('201 – 145 Ma')
    expect(html).toContain('âge déduit de la notation BRGM')
  })

  it("écrit « non renseigné par le BRGM » sans âge ni classe d'âge", async () => {
    const html = await renderPanel({ NOTATION: 'cristallinX', DESCR: 'Granites' })
    expect(html).toContain('non renseigné par le BRGM')
    expect(html).not.toContain('Âge absolu')
  })
})

describe('detail-panel, fermeture au changement de région', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
  })

  it('ferme un panneau ouvert et appelle le rappel de fermeture', async () => {
    const { openDetailPanel, setupDetailPanel } = await import('../detail-panel.ts')
    const onClose = vi.fn()
    setupDetailPanel({ on: vi.fn() } as never, onClose)
    openDetailPanel({ properties: { NOTATION: 'j3', DESCR: 'Calcaires' } } as never)
    await panelReady()
    const panel = document.querySelector('.detail-panel')!
    expect(panel.classList.contains('open')).toBe(true)
    document.dispatchEvent(new CustomEvent('regionchange', { detail: 'bretagne' }))
    expect(panel.classList.contains('open')).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('ne fait rien quand le panneau est fermé ou jamais ouvert', async () => {
    const { openDetailPanel, closeDetailPanel, setupDetailPanel } =
      await import('../detail-panel.ts')
    const onClose = vi.fn()
    setupDetailPanel({ on: vi.fn() } as never, onClose)
    expect(() =>
      document.dispatchEvent(new CustomEvent('regionchange', { detail: 'bretagne' }))
    ).not.toThrow()
    expect(onClose).not.toHaveBeenCalled()
    openDetailPanel({ properties: { NOTATION: 'j3', DESCR: 'Calcaires' } } as never)
    await panelReady()
    closeDetailPanel()
    onClose.mockClear()
    document.dispatchEvent(new CustomEvent('regionchange', { detail: 'bretagne' }))
    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('detail-panel, composition type indicative', () => {
  const rock = {
    type: 'metamorphique',
    origin: 'regional',
    facies: 'Faciès test',
    texture: 'Texture test',
    minerals: [
      { name: 'feldspath potassique', percent: '32%' },
      { name: 'hornblende', percent: '3%' },
    ],
  }

  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
    vi.mocked(extractLithology).mockReturnValue(['schiste'])
    vi.mocked(getRockInfo).mockReturnValue(rock as never)
  })

  afterEach(() => {
    vi.mocked(extractLithology).mockReset().mockReturnValue([])
    vi.mocked(getRockInfo).mockReset().mockReturnValue(undefined)
  })

  it('titre la section comme indicative et hors BRGM', async () => {
    const html = await renderPanel({ NOTATION: 'k1', DESCR: 'Schistes' })
    expect(html).toContain('Composition type (valeurs indicatives, hors BRGM)')
    expect(html).not.toContain('Pétrographie')
  })

  it('précise en bas de fiche que la composition ne vient pas du BRGM', async () => {
    const html = await renderPanel({ NOTATION: 'k1', DESCR: 'Schistes' })
    expect(html).toContain('Source : BD Charm-50 © BRGM')
    expect(html).toContain('valeurs indicatives de référence, non issues du BRGM')
  })

  it("affiche le type et l'origine accentués, la valeur logique restant inchangée", async () => {
    const html = await renderPanel({ NOTATION: 'k1', DESCR: 'Schistes' })
    expect(html).toContain('Roche métamorphique')
    expect(html).toContain('régional')
    expect(html).toContain('Faciès')
    expect(rock.type).toBe('metamorphique')
  })

  it('met en forme le nom du minéral', async () => {
    const html = await renderPanel({ NOTATION: 'k1', DESCR: 'Schistes' })
    expect(html).toContain('Feldspath potassique')
    expect(html).toContain('Hornblende')
  })

  it("n'ajoute pas la mention de composition quand aucune roche n'est reconnue", async () => {
    vi.mocked(getRockInfo).mockReturnValue(undefined)
    const html = await renderPanel({ NOTATION: 'k1', DESCR: 'Schistes' })
    expect(html).not.toContain('Composition type')
    expect(html).not.toContain('non issues du BRGM')
  })
})

describe('detail-panel, ouvertures rapprochées', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
    vi.mocked(getEnrichedFossils).mockReset()
  })

  it("n'écrase pas la fiche récente par celle d'une ouverture plus lente", async () => {
    let releaseSlow!: () => void
    vi.mocked(getEnrichedFossils).mockImplementation((_sheet, notation) =>
      notation === 'LENTE' ? new Promise((r) => (releaseSlow = () => r({}))) : Promise.resolve({})
    )
    const { openDetailPanel } = await import('../detail-panel.ts')

    openDetailPanel({ properties: { NOTATION: 'LENTE', DESCR: 'Lente' } } as never)
    openDetailPanel({ properties: { NOTATION: 'RAPIDE', DESCR: 'Rapide' } } as never)
    await panelReady()
    await vi.waitFor(() => expect(releaseSlow).toBeTypeOf('function'))
    releaseSlow()
    await new Promise((r) => setTimeout(r, 20))

    expect(document.querySelector('.detail-panel-title')?.textContent).toBe('RAPIDE')
  })
})

type Handler = (e?: unknown) => void

function detailMap(existing: string[]) {
  const handlers = new Map<string, Handler>()
  const map = {
    getLayer: vi.fn((id: string) => (existing.includes(id) ? {} : undefined)),
    queryRenderedFeatures: vi.fn((_p: unknown, opts: { layers: string[] }) => {
      for (const id of opts.layers) {
        if (!existing.includes(id)) throw new Error(`The layer '${id}' does not exist`)
      }
      return []
    }),
    on: vi.fn((evt: string, h: Handler) => handlers.set(evt, h)),
  }
  return { map, click: () => handlers.get('click')!({ point: { x: 1, y: 1 } }) }
}

describe('detail-panel, clic sur la carte', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
    vi.doMock('../../map/region-manager.ts', () => ({ getCurrentRegionId: () => 'bretagne' }))
  })
  afterEach(() => {
    vi.doUnmock('../../map/region-manager.ts')
  })

  it('ne leve pas quand les couches de la region ne sont pas encore ajoutees', async () => {
    const { setupDetailPanel } = await import('../detail-panel.ts')
    const { map, click } = detailMap([])
    const onClose = vi.fn()
    setupDetailPanel(map as never, onClose)
    expect(() => click()).not.toThrow()
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled()
  })

  it('interroge seulement les couches existantes et ferme sans resultat', async () => {
    const { openDetailPanel, setupDetailPanel } = await import('../detail-panel.ts')
    const { map, click } = detailMap(['geology-fill__bretagne'])
    setupDetailPanel(map as never, vi.fn())
    openDetailPanel({ properties: { NOTATION: 'j3', DESCR: 'Calcaires' } } as never)
    await panelReady()
    click()
    expect(map.queryRenderedFeatures).toHaveBeenCalledTimes(1)
    expect(map.queryRenderedFeatures).toHaveBeenCalledWith(expect.anything(), {
      layers: ['geology-fill__bretagne'],
    })
    expect(document.querySelector('.detail-panel')!.classList.contains('open')).toBe(false)
  })

  it('ignore le clic sur un territoire raster', async () => {
    const { store } = await import('../../core/state.ts')
    vi.mocked(store.getState).mockReturnValue({ mode: 'national', regionId: 'martinique' } as never)
    const { setupDetailPanel } = await import('../detail-panel.ts')
    const { map, click } = detailMap(['geology-fill__martinique'])
    setupDetailPanel(map as never, vi.fn())
    click()
    expect(map.getLayer).not.toHaveBeenCalled()
    expect(map.queryRenderedFeatures).not.toHaveBeenCalled()
  })
})

describe('detail-panel, territoire raster', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
  })

  it('ferme la fiche ouverte quand un territoire raster est charge', async () => {
    const { bus } = await import('../../core/events.ts')
    const { openDetailPanel, setupDetailPanel } = await import('../detail-panel.ts')
    const { store } = await import('../../core/state.ts')
    const onClose = vi.fn()
    setupDetailPanel({ on: vi.fn() } as never, onClose)
    openDetailPanel({ properties: { NOTATION: 'j3', DESCR: 'Calcaires' } } as never)
    await panelReady()
    const loaded = vi
      .mocked(bus.on)
      .mock.calls.filter((c) => c[0] === 'region:loaded')
      .at(-1)![1] as Handler
    vi.mocked(store.getState).mockReturnValue({ mode: 'national', regionId: 'bretagne' } as never)
    loaded({ regionId: 'bretagne' })
    expect(onClose).not.toHaveBeenCalled()
    vi.mocked(store.getState).mockReturnValue({ mode: 'national', regionId: 'martinique' } as never)
    loaded({ regionId: 'martinique' })
    expect(document.querySelector('.detail-panel')!.classList.contains('open')).toBe(false)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('detail-panel, touche Echap', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="map"></div>'
    vi.resetModules()
  })

  const key = (k: string) =>
    document
      .querySelector('.detail-panel')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))

  it('ferme encore la fiche apres une autre touche', async () => {
    const { openDetailPanel, setupDetailPanel } = await import('../detail-panel.ts')
    setupDetailPanel({ on: vi.fn() } as never, vi.fn())
    openDetailPanel({ properties: { NOTATION: 'j3', DESCR: 'Calcaires' } } as never)
    await panelReady()
    key('Tab')
    key('a')
    expect(document.querySelector('.detail-panel')!.classList.contains('open')).toBe(true)
    key('Escape')
    expect(document.querySelector('.detail-panel')!.classList.contains('open')).toBe(false)
  })

  it("n'accumule pas d'ecouteur apres trois ouvertures", async () => {
    const { openDetailPanel, setupDetailPanel } = await import('../detail-panel.ts')
    const onClose = vi.fn()
    setupDetailPanel({ on: vi.fn() } as never, onClose)
    for (let i = 0; i < 3; i++) {
      openDetailPanel({ properties: { NOTATION: `j${i}`, DESCR: 'Calcaires' } } as never)
      await panelReady()
    }
    key('Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('ne fait rien quand la fiche est fermee', async () => {
    const { openDetailPanel, closeDetailPanel, setupDetailPanel } =
      await import('../detail-panel.ts')
    const onClose = vi.fn()
    setupDetailPanel({ on: vi.fn() } as never, onClose)
    openDetailPanel({ properties: { NOTATION: 'j3', DESCR: 'Calcaires' } } as never)
    await panelReady()
    closeDetailPanel()
    onClose.mockClear()
    key('Escape')
    expect(onClose).not.toHaveBeenCalled()
  })
})
