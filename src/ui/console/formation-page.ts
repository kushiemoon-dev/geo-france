import type * as maplibregl from 'maplibre-gl'
import type { Sheet } from '../../config/notices.ts'
import { isRasterRegion } from '../../config/regions.ts'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { activeLayers } from '../../map/active-layers.ts'
import { goToSheet } from '../../map/navigate.ts'
import { contrastText } from '../../utils/contrast.ts'
import { formatMa } from '../../utils/format.ts'
import {
  buildFormationSheet,
  type FormationSheet,
  type TextPart,
} from '../../utils/formation-sheet.ts'
import { FOSSIL_TERM_WIKI_SLUGS, LITHO_WIKI_SLUGS } from '../../utils/geology-data.ts'
import { timeRuler } from '../../utils/time-ruler.ts'
import { withFormationParams } from '../../utils/url-hash.ts'
import { h } from './dom.ts'
import type { ConsoleParts } from './shell.ts'
import { showTab } from './tabs.ts'

export interface FormationActions {
  onClose: () => void
  onFrameSheet: (sheet: Sheet) => void
}

const wikiUrl = (slug: string): string =>
  `https://fr.wikipedia.org/wiki/${encodeURIComponent(slug)}`
const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

function link(text: string, href: string): HTMLAnchorElement {
  return h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, text)
}

const partNode = ({ text, slug }: TextPart): Node | string =>
  slug ? link(text, wikiUrl(slug)) : text

/** The parts of a row, empty ones dropped, joined by the separator. */
function joinParts(parts: readonly TextPart[], separator: string): (Node | string)[] {
  const kept = parts.filter((p) => p.text)
  return kept.flatMap((p, i) => (i === 0 ? [partNode(p)] : [separator, partNode(p)]))
}

const row = (label: string, ...value: (Node | string)[]): Node[] => [
  h('dt', {}, label),
  h('dd', {}, ...value),
]

const section = (title: (Node | string)[], ...content: Node[]): HTMLElement =>
  h('section', {}, h('h3', {}, ...title), ...content)

function tags(
  items: readonly string[],
  slugs: Record<string, string>,
  dotted?: ReadonlySet<string>
) {
  return h(
    'ul',
    { class: 'etiquettes' },
    ...items.map((term) => {
      const slug = slugs[term]
      const cls = dotted?.has(term) ? 'tag-enriched' : ''
      return h('li', { class: cls }, slug ? link(term, wikiUrl(slug)) : term)
    })
  )
}

function header(s: FormationSheet, actions: FormationActions): HTMLElement {
  const age =
    s.startMa !== null && s.endMa !== null ? formatMa(s.startMa, s.endMa) : 'âge non renseigné'
  const period = s.unit?.label ?? (s.periode || 'Indéterminé')
  const sheetLine: (Node | string)[] = [`${period}, ${age}`]
  if (s.sheet) {
    const sheet = s.sheet
    const button = h('button', { type: 'button' }, `${sheet.sheet} ${sheet.name}`)
    button.addEventListener('click', () => actions.onFrameSheet(sheet))
    sheetLine.push(h('br'), 'Feuille ', button)
  }
  return h(
    'header',
    { class: 'fiche-tete' },
    h('p', { class: 'fiche-code' }, s.notation),
    h('h2', { class: 'fiche-nom', id: 'fiche-nom' }, s.name),
    ...(s.lithoLine ? [h('p', { class: 'fiche-litho' }, s.lithoLine)] : []),
    h('p', { class: 'fiche-feuille' }, ...sheetLine)
  )
}

function ruler(s: FormationSheet): Node[] {
  const r = timeRuler(s.unit, s.startMa, s.endMa)
  if (!r) return []
  const slice = h('div', { class: 'temps-tranche' })
  slice.style.setProperty('--de', `${(r.from * 100).toFixed(1)}%`)
  slice.style.setProperty('--large', `${(r.width * 100).toFixed(1)}%`)
  return [
    h(
      'div',
      { class: 'temps' },
      h('div', { class: 'temps-piste' }, slice),
      h('div', { class: 'temps-bornes' }, h('span', {}, r.startLabel), h('span', {}, r.endLabel)),
      h('p', { class: 'temps-texte' }, r.text)
    ),
  ]
}

function photo(s: FormationSheet): Node[] {
  if (!s.image) return []
  const img = h('img', { src: s.image.src, alt: `Échantillon de ${s.image.name}`, loading: 'lazy' })
  const figure = h(
    'figure',
    { class: 'fiche-photo' },
    img,
    h(
      'figcaption',
      {},
      `${capitalise(s.image.name)}, échantillon type${s.image.credit ? ` (${s.image.credit})` : ''}`
    )
  )
  img.addEventListener('error', () => figure.remove())
  return [figure]
}

function ageSection(s: FormationSheet): HTMLElement {
  const rows = s.ageRows.flatMap((r) => row(r.label, ...joinParts(r.parts, r.separator)))
  if (s.rockType) rows.push(...row('Type de roche', s.rockType))
  return section(['Âge et stratigraphie'], h('dl', { class: 'lignes' }, ...rows))
}

function compositionSection(s: FormationSheet): Node[] {
  const rock = s.rock
  if (!rock) return []
  const rows = [
    ...row('Type', rock.typeLabel, ...(rock.origin ? [' ', partNode(rock.origin)] : [])),
    ...(rock.facies ? row('Faciès', rock.facies) : []),
    ...(rock.texture ? row('Texture', rock.texture) : []),
  ]
  const bars = rock.minerals.map((m) => {
    const fill = h('div', { class: 'mineral-part' })
    fill.style.width = `${m.pct}%`
    fill.style.setProperty('--m', m.color)
    return h(
      'div',
      { class: 'mineral' },
      h('span', {}, m.name),
      h('div', { class: 'mineral-piste' }, fill),
      h('span', {}, m.percent),
      ...(m.formula ? [h('small', { class: 'mineral-formule' }, m.formula)] : [])
    )
  })
  return [
    section(
      ['Composition type ', h('small', {}, 'valeurs indicatives, hors BRGM')],
      h('dl', { class: 'lignes' }, ...rows),
      h('div', { class: 'mineraux' }, ...bars)
    ),
  ]
}

const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.$/, '')

// A description that only repeats the title adds nothing.
function descriptionSection(s: FormationSheet): Node[] {
  return s.descr && plain(s.descr) !== plain(s.name)
    ? [section(['Description du BRGM'], h('p', { class: 'fiche-texte' }, s.descr))]
    : []
}

function tagSections(s: FormationSheet): Node[] {
  const groups = Object.entries(s.fossils).filter(([g, terms]) => g !== 'genres' && terms.length)
  const out: Node[] = []
  if (s.lithology.length) out.push(section(['Lithologie'], tags(s.lithology, LITHO_WIKI_SLUGS)))
  if (groups.length) {
    out.push(
      section(
        ['Fossiles cités'],
        h(
          'dl',
          { class: 'fossiles' },
          ...groups.flatMap(([group, terms]) => [
            h('dt', {}, group),
            h('dd', {}, tags(terms, FOSSIL_TERM_WIKI_SLUGS, s.enrichedTerms)),
          ])
        ),
        ...(s.enrichedTerms.size > 0
          ? [
              h(
                'p',
                { class: 'fossil-inferred-note' },
                'Termes en pointillés : données notices BRGM'
              ),
            ]
          : [])
      )
    )
  }
  return out
}

function footer(s: FormationSheet): Node[] {
  const wikiLabel = s.periode || 'Géologie'
  const links = [
    ...(s.sheet
      ? [link(`Notice de la feuille ${s.sheet.sheet} ${s.sheet.name} (PDF, BRGM)`, s.sheet.url)]
      : []),
    ...(s.wikiUrl ? [link(`${wikiLabel} sur Wikipédia`, s.wikiUrl)] : []),
  ]
  const source: (Node | string)[] = [
    'Source : BD Charm-50 © BRGM, ',
    link(
      'Données libres, Licence Etalab 2.0',
      'https://www.etalab.gouv.fr/licence-ouverte-open-licence'
    ),
    '.',
  ]
  if (s.rock)
    source.push(' Composition type : valeurs indicatives de référence, non issues du BRGM.')
  const linksSection = section(['Pour aller plus loin'], ...links)
  linksSection.classList.add('fiche-liens')
  return [linksSection, h('p', { class: 'source' }, ...source)]
}

/** The full formation sheet as DOM, from its data model. */
export function renderFormation(s: FormationSheet, actions: FormationActions): HTMLElement {
  const close = h('button', { type: 'button', class: 'volet-retour' }, 'Fermer la fiche')
  close.addEventListener('click', () => actions.onClose())
  const sheet = h(
    'div',
    { class: 'fiche' },
    header(s, actions),
    ...ruler(s),
    ...photo(s),
    ageSection(s),
    ...compositionSection(s),
    ...descriptionSection(s),
    ...tagSections(s),
    ...footer(s)
  )
  // One root: the colours are inherited by the header and the ruler.
  const root = h('div', { class: 'fiche-page' }, close, sheet)
  root.style.setProperty('--c', s.color)
  root.style.setProperty('--t', contrastText(s.color))
  return root
}

type Builder = typeof buildFormationSheet

let page: HTMLElement | null = null
let currentMap: maplibregl.Map | null = null
let build: Builder = buildFormationSheet
let seq = 0
let isOpen = false

/** Closes the formation sheet (back to the map) when it is the one showing. */
export function closeFormation(): void {
  if (store.getState().tab === 'fiche') showTab('vue')
}

// replaceState only: the back button must not fill up with every opened sheet.
function writeHash(hash: string): void {
  history.replaceState(history.state, '', `${location.pathname}${location.search}${hash}`)
}

/** Opens the drawer on a formation: a loading state first, the sheet once built. */
export function openFormation(
  feature: { properties: Record<string, unknown> },
  lngLat?: { lng: number; lat: number }
): void {
  if (!page) return
  if (lngLat) {
    const f = String(feature.properties['NOTATION'] ?? '')
    writeHash(withFormationParams(location.hash, f ? { f, ...lngLat } : null))
  }
  const target = page
  const mine = ++seq
  isOpen = true
  target.setAttribute('aria-busy', 'true')
  target.replaceChildren(
    h('p', { class: 'instrument-note fiche-chargement' }, 'Chargement de la fiche…')
  )
  showTab('fiche')

  build(feature.properties, lngLat)
    .then((sheet) => {
      if (mine !== seq || store.getState().tab !== 'fiche') return
      target.replaceChildren(
        renderFormation(sheet, {
          onClose: closeFormation,
          onFrameSheet: (s) => currentMap && void goToSheet(currentMap, s),
        })
      )
      target.removeAttribute('aria-busy')
      target.setAttribute('aria-labelledby', 'fiche-nom')
      target.scrollTop = 0
    })
    .catch(() => {
      if (mine !== seq) return
      target.removeAttribute('aria-busy')
      target.replaceChildren(
        h('p', { class: 'instrument-note' }, 'La fiche n’a pas pu être construite.')
      )
    })
}

/** Wires the formation page: closing rules, and the detail:close announcement. */
export function setupFormationPage(
  map: maplibregl.Map,
  { pages }: Pick<ConsoleParts, 'pages'>,
  builder: Builder = buildFormationSheet
): void {
  page = pages.formation
  currentMap = map
  build = builder

  bus.on('tab:change', ({ tab }) => {
    if (tab === 'fiche' || !isOpen) return
    isOpen = false
    seq++
    bus.emit('detail:close')
  })
  bus.on('detail:close', () => writeHash(withFormationParams(location.hash, null)))
  bus.on('region:loaded', closeFormation)
  bus.on('mode:change', closeFormation)

  // A click on an empty spot of the map closes the sheet; printed mode and raster
  // territories have their own click handling.
  map.on('click', (e) => {
    const { mode, regionId } = store.getState()
    if (store.getState().tab !== 'fiche' || mode === 'local' || isRasterRegion(regionId)) return
    const layers = activeLayers(map, ['geology-fill', 'dip-points'])
    if (layers.length > 0 && map.queryRenderedFeatures(e.point, { layers }).length > 0) return
    closeFormation()
  })
}
