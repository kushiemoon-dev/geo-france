// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type * as maplibregl from 'maplibre-gl'
import type { Sheet } from '../../../config/notices.ts'
import { AGE_UNITS } from '../../../utils/age-units.ts'
import type { FormationSheet } from '../../../utils/formation-sheet.ts'

const goToSheet = vi.fn()
vi.mock('../../../map/navigate.ts', () => ({ goToSheet: (...a: unknown[]) => goToSheet(...a) }))

import { store } from '../../../core/state.ts'
import { bus } from '../../../core/events.ts'
import { renderFormation, setupFormationPage, openFormation } from '../formation-page.ts'

const carb = AGE_UNITS.find((u) => u.key === 'carbonifere')!
const carhaix = {
  sheet: '0277',
  name: 'Carhaix-Plouguer',
  url: 'http://notice/0277.pdf',
  regions: ['bretagne'],
  bbox: [0, 0, 1, 1],
} as Sheet

function make(over: Partial<FormationSheet> = {}): FormationSheet {
  return {
    id: 1,
    notation: 'h2bS',
    rawNotation: 'h2bS',
    descr: 'Schistes (Formation de Pont-Buis). Viséen',
    name: 'Formation de Pont-Buis',
    lithoLine: 'Schistes parfois ardoisiers',
    unit: carb,
    color: carb.color,
    ageFromBrgm: true,
    ageRows: [
      {
        label: 'Ère / période',
        parts: [{ text: 'Paléozoïque', slug: 'Paléozoïque' }, { text: 'Carbonifère' }],
        separator: ' / ',
      },
      { label: 'Âge absolu', parts: [{ text: '358.9 – 298.9 Ma' }], separator: '' },
    ],
    ere: 'Paléozoïque',
    periode: 'Carbonifère',
    startMa: 350,
    endMa: 330,
    sheet: carhaix,
    rockType: null,
    rock: null,
    image: null,
    lithology: [],
    fossils: {},
    enrichedTerms: new Set<string>(),
    wikiUrl: '',
    ...over,
  }
}

const actions = () => ({ onClose: vi.fn(), onFrameSheet: vi.fn() })

describe('renderFormation', () => {
  it('titles the sheet by the readable name, code and lithology beneath', () => {
    const el = renderFormation(make(), actions())
    const title = el.querySelector('h2')!
    expect(title.textContent).toBe('Formation de Pont-Buis')
    expect(title.id).toBe('fiche-nom')
    expect(el.querySelector('.fiche-code')!.textContent).toBe('h2bS')
    expect(el.querySelector('.fiche-litho')!.textContent).toBe('Schistes parfois ardoisiers')
  })

  it('shows period, age and the sheet, and frames it on demand', () => {
    const a = actions()
    const el = renderFormation(make(), a)
    const line = el.querySelector('.fiche-feuille')!.textContent!
    expect(line).toContain('Carbonifère, 350 à 330 Ma')
    const button = el.querySelector<HTMLButtonElement>('.fiche-feuille button')!
    expect(button.textContent).toBe('0277 Carhaix-Plouguer')
    button.click()
    expect(a.onFrameSheet).toHaveBeenCalledWith(carhaix)
  })

  it('says the age is not given, and omits the sheet button, when unknown', () => {
    const el = renderFormation(
      make({ startMa: null, endMa: null, sheet: null, unit: null }),
      actions()
    )
    expect(el.querySelector('.fiche-feuille')!.textContent).toContain('âge non renseigné')
    expect(el.querySelector('.fiche-feuille button')).toBeNull()
  })

  it('colours the header with the age unit', () => {
    const el = renderFormation(make(), actions())
    expect(el.style.getPropertyValue('--c')).toBe(carb.color)
    expect(el.style.getPropertyValue('--t')).toMatch(/^#/)
  })

  it('has a close button that closes', () => {
    const a = actions()
    const el = renderFormation(make(), a)
    const close = el.querySelector<HTMLButtonElement>('.volet-retour')!
    expect(close.textContent).toBe('Fermer la fiche')
    close.click()
    expect(a.onClose).toHaveBeenCalled()
  })

  it('draws the time ruler when the age is known', () => {
    const el = renderFormation(make(), actions())
    expect(el.querySelector('.temps')).not.toBeNull()
    expect(el.querySelector<HTMLElement>('.temps-tranche')!.style.getPropertyValue('--de')).toMatch(
      /%$/
    )
    expect(el.querySelector('.temps-texte')!.textContent).toContain('dans le Carbonifère')
    expect(renderFormation(make({ unit: null }), actions()).querySelector('.temps')).toBeNull()
  })

  it('renders the age rows with Wikipedia links where a slug is known', () => {
    const el = renderFormation(make(), actions())
    const section = [...el.querySelectorAll('section')].find(
      (s) => s.querySelector('h3')!.textContent === 'Âge et stratigraphie'
    )!
    expect(section.textContent).toContain('Ère / période')
    const link = section.querySelector<HTMLAnchorElement>('a')!
    expect(link.href).toContain('fr.wikipedia.org/wiki/')
    expect(link.target).toBe('_blank')
    expect(link.rel).toBe('noopener noreferrer')
    expect(section.textContent).toContain('Paléozoïque / Carbonifère')
  })

  it('shows the photo with its credit, and drops the figure if the image fails', () => {
    const el = renderFormation(
      make({
        image: { src: '/images/rocks/schiste.jpg', name: 'schiste', credit: 'Auteur, CC BY-SA' },
      }),
      actions()
    )
    const figure = el.querySelector('figure')!
    expect(figure.querySelector('img')!.getAttribute('alt')).toBe('Échantillon de schiste')
    expect(figure.querySelector('figcaption')!.textContent).toBe(
      'Schiste, échantillon type (Auteur, CC BY-SA)'
    )
    figure.querySelector('img')!.dispatchEvent(new Event('error'))
    expect(el.querySelector('figure')).toBeNull()
  })

  it('shows the indicative composition with its bars', () => {
    const el = renderFormation(
      make({
        rock: {
          typeLabel: 'Roche métamorphique',
          origin: { text: 'régional' },
          facies: 'Schistes verts',
          texture: 'Schisteuse',
          minerals: [{ name: 'Quartz', percent: '40%', pct: 40, color: '#abc', formula: 'SiO2' }],
        },
      }),
      actions()
    )
    const section = [...el.querySelectorAll('section')].find((s) =>
      s.querySelector('h3')!.textContent!.startsWith('Composition type')
    )!
    expect(section.querySelector('h3')!.textContent).toContain('valeurs indicatives, hors BRGM')
    expect(section.textContent).toContain('Roche métamorphique régional')
    expect(section.textContent).toContain('Schistes verts')
    const bar = section.querySelector<HTMLElement>('.mineral-part')!
    expect(bar.style.width).toBe('40%')
    expect(section.textContent).toContain('40%')
    expect(el.querySelector('.source')!.textContent).toContain('valeurs indicatives de référence')
  })

  it('hides the BRGM description when it repeats the name', () => {
    const el = renderFormation(
      make({ name: 'Loess weichséliens carbonatés', descr: 'Loess weichséliens carbonatés.' }),
      actions()
    )
    expect(el.textContent).not.toContain('Description du BRGM')
  })

  it('shows the BRGM description and lithology tags linked when possible', () => {
    const el = renderFormation(make({ lithology: ['schiste', 'zzz-inconnu'] }), actions())
    expect(el.textContent).toContain('Description du BRGM')
    expect(el.textContent).toContain('Schistes (Formation de Pont-Buis). Viséen')
    const tags = [...el.querySelectorAll('.etiquettes li')].map((t) => t.textContent)
    expect(tags).toEqual(['schiste', 'zzz-inconnu'])
  })

  it('lists fossils by group, dotted when they come from the notices, without the genera group', () => {
    const el = renderFormation(
      make({
        fossils: { trilobites: ['trilobite'], genres: ['Olenus'] },
        enrichedTerms: new Set(['trilobite']),
      }),
      actions()
    )
    const section = [...el.querySelectorAll('section')].find(
      (s) => s.querySelector('h3')!.textContent === 'Fossiles cités'
    )!
    expect(section.textContent).toContain('trilobites')
    expect(section.textContent).not.toContain('Olenus')
    expect(section.querySelector('.tag-enriched')).not.toBeNull()
    expect(section.textContent).toContain('Termes en pointillés : données notices BRGM')
  })

  it('has no fossil section without fossils', () => {
    const el = renderFormation(make(), actions())
    expect(el.textContent).not.toContain('Fossiles cités')
  })

  it('links to the notice PDF and Wikipedia, and credits the source', () => {
    const el = renderFormation(
      make({ wikiUrl: 'https://fr.wikipedia.org/wiki/Carbonif%C3%A8re' }),
      actions()
    )
    const links = [...el.querySelectorAll<HTMLAnchorElement>('.fiche-liens a')]
    expect(links.map((l) => l.textContent)).toEqual([
      'Notice de la feuille 0277 Carhaix-Plouguer (PDF, BRGM)',
      'Carbonifère sur Wikipédia',
    ])
    expect(links.every((l) => l.rel === 'noopener noreferrer')).toBe(true)
    expect(el.querySelector('.source')!.textContent).toContain('Etalab 2.0')
  })

  it('never interprets BRGM text as markup', () => {
    const el = renderFormation(
      make({ name: '<img src=x onerror=alert(1)>', descr: '<script>alert(1)</script>' }),
      actions()
    )
    expect(el.querySelector('img[src="x"]')).toBeNull()
    expect(el.querySelector('script')).toBeNull()
    expect(el.querySelector('h2')!.textContent).toBe('<img src=x onerror=alert(1)>')
  })
})

describe('formation page in the drawer', () => {
  const builder = vi.fn()
  let page: HTMLElement

  function mapWith(hits: boolean) {
    const handlers = new Map<string, (e: unknown) => void>()
    return {
      map: {
        on: vi.fn((e: string, h: (e: unknown) => void) => void handlers.set(e, h)),
        getLayer: vi.fn(() => ({})),
        queryRenderedFeatures: vi.fn(() => (hits ? [{}] : [])),
      } as unknown as maplibregl.Map,
      click: () => handlers.get('click')?.({ point: { x: 1, y: 1 } }),
    }
  }

  beforeEach(() => {
    document.body.innerHTML = '<aside><article id="fiche" data-page="fiche"></article></aside>'
    page = document.getElementById('fiche')!
    builder.mockReset()
    goToSheet.mockClear()
    store.setState({ tab: 'vue', mode: 'national', regionId: 'bretagne' })
  })

  const setup = (hits = false) => {
    const m = mapWith(hits)
    setupFormationPage(m.map, { pages: { formation: page } as never }, builder)
    return m
  }

  it('opens the drawer on the sheet tab and renders the sheet when ready', async () => {
    builder.mockResolvedValue(make())
    setup()
    const lngLat = { lng: -3.5, lat: 48.2 }
    openFormation({ properties: { NOTATION: 'h2bS' } }, lngLat)
    expect(store.getState().tab).toBe('fiche')
    expect(page.getAttribute('aria-busy')).toBe('true')
    await vi.waitFor(() => expect(page.querySelector('h2')).not.toBeNull())
    expect(builder).toHaveBeenCalledWith({ NOTATION: 'h2bS' }, lngLat)
    expect(page.getAttribute('aria-busy')).toBeNull()
    expect(page.getAttribute('aria-labelledby')).toBe('fiche-nom')
  })

  it('writes the formation in the URL with replaceState, never pushState', async () => {
    builder.mockResolvedValue(make())
    setup()
    history.replaceState(history.state, '', '#z=12/49.28/-0.7')
    const replace = vi.spyOn(history, 'replaceState')
    const push = vi.spyOn(history, 'pushState')
    openFormation({ properties: { NOTATION: 'OE L' } }, { lng: -0.7, lat: 49.28 })
    expect(replace).toHaveBeenCalled()
    expect(location.hash).toBe('#z=12/49.28/-0.7&f=OE%20L&p=49.28/-0.7')
    expect(push).not.toHaveBeenCalled()
    replace.mockRestore()
    push.mockRestore()
  })

  it('leaves the URL alone when there is no point to open at', () => {
    builder.mockResolvedValue(make())
    setup()
    history.replaceState(history.state, '', '#z=12/49.28/-0.7')
    openFormation({ properties: { NOTATION: 'OE' } })
    expect(location.hash).toBe('#z=12/49.28/-0.7')
  })

  it('removes the formation from the URL when the sheet closes', async () => {
    builder.mockResolvedValue(make())
    setup()
    history.replaceState(history.state, '', '#z=12/49.28/-0.7')
    openFormation({ properties: { NOTATION: 'OE' } }, { lng: -0.7, lat: 49.28 })
    await vi.waitFor(() => expect(page.querySelector('.volet-retour')).not.toBeNull())
    page.querySelector<HTMLElement>('.volet-retour')!.click()
    expect(location.hash).toBe('#z=12/49.28/-0.7')
  })

  it('keeps the most recent sheet when an older one answers late', async () => {
    let resolveOld: (s: FormationSheet) => void = () => {}
    builder.mockImplementationOnce(() => new Promise<FormationSheet>((r) => (resolveOld = r)))
    builder.mockResolvedValueOnce(make({ name: 'Nouvelle formation' }))
    setup()
    openFormation({ properties: { NOTATION: 'a' } })
    openFormation({ properties: { NOTATION: 'b' } })
    await vi.waitFor(() => expect(page.querySelector('h2')?.textContent).toBe('Nouvelle formation'))
    resolveOld(make({ name: 'Ancienne formation' }))
    await Promise.resolve()
    expect(page.querySelector('h2')!.textContent).toBe('Nouvelle formation')
  })

  it('closes from its button, announcing detail:close', async () => {
    builder.mockResolvedValue(make())
    setup()
    const closed = vi.fn()
    bus.on('detail:close', closed)
    openFormation({ properties: {} })
    await vi.waitFor(() => expect(page.querySelector('.volet-retour')).not.toBeNull())
    page.querySelector<HTMLElement>('.volet-retour')!.click()
    expect(store.getState().tab).toBe('vue')
    expect(closed).toHaveBeenCalledTimes(1)
    bus.off('detail:close', closed)
  })

  it('announces detail:close when another tab replaces it', async () => {
    builder.mockResolvedValue(make())
    setup()
    const closed = vi.fn()
    bus.on('detail:close', closed)
    openFormation({ properties: {} })
    await vi.waitFor(() => expect(page.querySelector('h2')).not.toBeNull())
    const { showTab } = await import('../tabs.ts')
    showTab('feuilles')
    expect(closed).toHaveBeenCalledTimes(1)
    bus.off('detail:close', closed)
  })

  it('closes when the region or the mode changes', async () => {
    builder.mockResolvedValue(make())
    setup()
    openFormation({ properties: {} })
    bus.emit('region:loaded', { regionId: 'normandie' })
    expect(store.getState().tab).toBe('vue')
    openFormation({ properties: {} })
    bus.emit('mode:change', { mode: 'local' })
    expect(store.getState().tab).toBe('vue')
  })

  it('closes on a click on an empty spot of the map, not on a formation', async () => {
    builder.mockResolvedValue(make())
    let m = setup(false)
    openFormation({ properties: {} })
    m.click()
    expect(store.getState().tab).toBe('vue')
    m = setup(true)
    openFormation({ properties: {} })
    m.click()
    expect(store.getState().tab).toBe('fiche')
  })

  it('frames the sheet from the header button', async () => {
    builder.mockResolvedValue(make())
    setup()
    openFormation({ properties: {} })
    await vi.waitFor(() => expect(page.querySelector('.fiche-feuille button')).not.toBeNull())
    page.querySelector<HTMLElement>('.fiche-feuille button')!.click()
    expect(goToSheet).toHaveBeenCalledWith(expect.anything(), carhaix)
  })
})
