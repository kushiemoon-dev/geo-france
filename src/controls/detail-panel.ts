import type * as maplibregl from 'maplibre-gl'
export type FeatureLike = { properties: Record<string, unknown> }
import {
  classifyNotation,
  extractLithology,
  extractFossils,
  filterFossilsByAge,
  LITHO_WIKI_SLUGS,
  FOSSIL_TERM_WIKI_SLUGS,
  METAMORPHISM_WIKI_SLUGS,
  ERE_WIKI_SLUGS,
  PERIODE_WIKI_SLUGS,
  ETAGE_WIKI_SLUGS,
} from '../utils/geology-data.ts'
import type { FossilGroups } from '../utils/geology-data.ts'
import { getEnrichedFossils, mergeFossils } from '../utils/fossils-enriched.ts'
import { parseDescrAge } from '../utils/descr-age.ts'
import { formationAge } from '../utils/age-units.ts'
import { rockTypeOf } from '../utils/rock-type.ts'
import { findSheetAtPoint } from '../utils/sheet-at-point.ts'
import { displayNotation } from '../utils/notation-display.ts'
import type { Sheet } from '../config/notices.ts'
import type { GeologyEntry } from '../utils/geology-data.ts'
import type { RockInfo } from '../utils/mineral-data.ts'
import { bus } from '../core/events.ts'
import { store } from '../core/state.ts'
import { getCurrentRegionId } from '../map/region-manager.ts'
import { DATA_REGIONS, isRasterRegion } from '../config/regions.ts'
import { escapeHtml } from '../utils/html.ts'

// Memoised lazy loaders: modules are fetched only when the panel first opens
let _mineralDataCache: Promise<typeof import('../utils/mineral-data.ts')> | null = null
function getMineralData() {
  return (_mineralDataCache ??= import('../utils/mineral-data.ts'))
}

let _noticesCache: Promise<typeof import('../config/notices.ts')> | null = null
function getNotices() {
  return (_noticesCache ??= import('../config/notices.ts'))
}

function renderTags(
  items: string[],
  className: string,
  wikiSlugs?: Record<string, string>,
  enrichedSet?: Set<string>
): string {
  if (items.length === 0) return ''
  return items
    .map((t) => {
      const slug = wikiSlugs?.[t]
      const extra = enrichedSet?.has(t) ? ' tag-enriched' : ''
      if (slug) {
        const url = `https://fr.wikipedia.org/wiki/${encodeURIComponent(slug)}`
        return `<a href="${url}" target="_blank" rel="noopener noreferrer" class="popup-tag ${className}${extra}">${escapeHtml(t)}</a>`
      }
      return `<span class="popup-tag ${className}${extra}">${escapeHtml(t)}</span>`
    })
    .join('')
}

function makeRow(label: string, valueHtml: string): string {
  return `<div class="detail-row"><span class="detail-row-label">${escapeHtml(label)}</span><span class="detail-row-value">${valueHtml}</span></div>`
}

function linkOrText(value: string, slug: string | undefined): string {
  if (!value) return ''
  if (!slug) return escapeHtml(value)
  const url = `https://fr.wikipedia.org/wiki/${encodeURIComponent(slug)}`
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(value)}</a>`
}

function ereRow(ere: string, periode: string): string {
  const ereHtml = [
    linkOrText(ere, ERE_WIKI_SLUGS[ere]),
    linkOrText(periode, PERIODE_WIKI_SLUGS[periode]),
  ]
    .filter(Boolean)
    .join(' / ')
  return makeRow('Ère géologique', ereHtml)
}

function absoluteAgeRow(startMa: number, endMa: number): string {
  return makeRow('Âge absolu', escapeHtml(`${startMa} – ${endMa} Ma`))
}

// Age rows, from the most reliable source: the age written by the BRGM in
// DESCR, then the classification of the notation (said so), else nothing is
// invented.
function renderAgeRows(geo: GeologyEntry, descr: string): string[] {
  const age = parseDescrAge(descr)
  if (age) {
    const parts: string[] = []
    if (age.ageStartMa != null && age.ageEndMa != null) {
      if (age.ere) parts.push(ereRow(age.ere, age.periode ?? ''))
      parts.push(absoluteAgeRow(age.ageStartMa, age.ageEndMa))
    }
    parts.push(makeRow('Âge (texte BRGM)', escapeHtml(age.label)))
    return parts
  }
  if (!geo.ere) return [makeRow('Âge', 'non renseigné par le BRGM')]

  const parts = [ereRow(geo.ere, geo.periode)]
  const periodeHtmlParts = [
    geo.systeme ? escapeHtml(geo.systeme) : '',
    linkOrText(geo.etage, ETAGE_WIKI_SLUGS[geo.etage]),
  ].filter(Boolean)
  if (periodeHtmlParts.length > 0) {
    parts.push(makeRow('Période', periodeHtmlParts.join(' – ')))
  }
  if (geo.ageStartMa != null && geo.ageEndMa != null) {
    parts.push(absoluteAgeRow(geo.ageStartMa, geo.ageEndMa))
  }
  parts.push(makeRow('Remarque', 'âge déduit de la notation BRGM'))
  return parts
}

function renderAgeSection(
  geo: GeologyEntry,
  notation: string,
  descr: string,
  sheet: Sheet | null
): string {
  const parts = renderAgeRows(geo, descr)

  const sheetHtml = sheet
    ? ` (<a href="${escapeHtml(sheet.url)}" target="_blank" rel="noopener noreferrer">feuille ${escapeHtml(sheet.sheet)} ↗</a>)`
    : ''
  parts.push(makeRow('Code BRGM', `${escapeHtml(displayNotation(notation))}${sheetHtml}`))

  if (descr) {
    parts.push(makeRow('Formation', escapeHtml(descr)))
  }

  return `<div class="detail-section-header">Âge &amp; Stratigraphie</div>${parts.join('')}`
}

async function renderPetrographySection(lithology: string[]): Promise<string> {
  const { getRockInfo, getMineralBarColor, getMineralInfo, displayRockType, displayRockOrigin } =
    await getMineralData()

  const seen = new Set<string>()
  let rockInfo: RockInfo | undefined

  for (const litho of lithology) {
    const key = litho.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    rockInfo = getRockInfo(key)
    if (rockInfo) break
  }

  if (!rockInfo) return ''

  const originSlug = rockInfo.origin ? METAMORPHISM_WIKI_SLUGS[rockInfo.origin] : undefined
  const originHtml = originSlug
    ? ` <a href="https://fr.wikipedia.org/wiki/${encodeURIComponent(originSlug)}" target="_blank" rel="noopener noreferrer">${escapeHtml(displayRockOrigin(rockInfo.origin))}</a>`
    : rockInfo.origin
      ? ` ${escapeHtml(displayRockOrigin(rockInfo.origin))}`
      : ''
  const typeHtml = `Roche ${escapeHtml(displayRockType(rockInfo.type))}${originHtml}`

  const typeRowHtml = `<div class="detail-row"><span class="detail-row-label">${escapeHtml('Type')}</span><span class="detail-row-value">${typeHtml}</span></div>`

  const otherRows: [string, string][] = []
  if (rockInfo.facies) otherRows.push(['Faciès', rockInfo.facies])
  if (rockInfo.texture) otherRows.push(['Texture', rockInfo.texture])

  const rowsHtml = [
    typeRowHtml,
    ...otherRows.map(
      ([label, value]) =>
        `<div class="detail-row"><span class="detail-row-label">${escapeHtml(label)}</span><span class="detail-row-value">${escapeHtml(value)}</span></div>`
    ),
  ].join('')

  const barsHtml = rockInfo.minerals
    .map((m) => {
      const pctNum = parseInt(m.percent, 10)
      const color = getMineralBarColor(m.name)
      const displayName = m.name.charAt(0).toUpperCase() + m.name.slice(1)
      const mineralInfo = getMineralInfo(m.name)
      const formulaLine = mineralInfo
        ? `<div class="mineral-bar-formula">${mineralInfo.formula}</div>`
        : ''

      return (
        `<div class="mineral-bar-row">` +
        `<span class="mineral-bar-name">${escapeHtml(displayName)}</span>` +
        `<div class="mineral-bar-track"><div class="mineral-bar-fill" style="width:${pctNum}%;background:${color}"></div></div>` +
        `<span class="mineral-bar-pct">${escapeHtml(m.percent)}</span>` +
        `</div>${formulaLine}`
      )
    })
    .join('')

  return `<div class="detail-section-header">Composition type (valeurs indicatives, hors BRGM)</div>${rowsHtml}<div style="margin-top:10px">${barsHtml}</div>`
}

const LITHO_PRIORITY = [
  'calcaire',
  'craie',
  'marne',
  'dolomie',
  'gres',
  'argile',
  'sable',
  'schiste',
  'granite',
  'basalte',
  'gneiss',
  'micaschiste',
  'quartzite',
  'ardoise',
  'silex',
  'rhyolite',
  'andesite',
  'dacite',
  'phonolite',
  'trachyte',
  'diorite',
  'granodiorite',
  'tonalite',
  'migmatite',
  'eclogite',
  'serpentinite',
  'ophite',
  'tuf',
  'loess',
  'limon',
  'argilite',
  'siltite',
  'grauwacke',
  'arkose',
  'pelite',
  'lumachelle',
  'oolite',
  'travertin',
  'falun',
  'radiolarite',
  'gaize',
  'meuliere',
  'tourbe',
  'leucogranite',
  'microgranite',
  'mylonite',
  'corneenne',
  'phyllade',
  'ampelite',
  'phtanite',
  'spilite',
  'cinerite',
  'trondhjemite',
  'tillite',
  'poudingue',
  'breche',
  'conglomerat',
  'alluvion',
  'colluvion',
  'greze',
  'tangue',
  'alterite',
]

function sortLithologyByPriority(lithology: string[]): string[] {
  const rank = (s: string) => {
    const i = LITHO_PRIORITY.indexOf(s.toLowerCase())
    return i === -1 ? LITHO_PRIORITY.length : i
  }
  return [...lithology].sort((a, b) => rank(a) - rank(b))
}

async function findRockImage(
  lithology: string[]
): Promise<{ image: string; name: string } | undefined> {
  const { getRockInfo, hasUsableImage } = await getMineralData()
  for (const litho of sortLithologyByPriority(lithology)) {
    const info = getRockInfo(litho)
    if (hasUsableImage(info)) return { image: info!.image!, name: litho }
  }
  return undefined
}

async function renderDetailContent(
  feature: FeatureLike,
  lngLat?: { lng: number; lat: number }
): Promise<string> {
  const p = feature.properties
  const notation = String(p['NOTATION'] || p['notation'] || 'N/A')
  const descr = String(p['DESCR'] || p['descr'] || p['DESCRIPTION'] || '')
  // CARTE is constant per department, not a sheet number: the sheet comes from
  // the clicked position.
  const { SHEETS } = await getNotices()
  const sheet = lngLat ? findSheetAtPoint(SHEETS, lngLat.lng, lngLat.lat) : null

  const geo = classifyNotation(notation)

  const lithology = extractLithology(descr)
  const extracted: FossilGroups = extractFossils(descr, geo.summary ?? '')
  // getEnrichedFossils comes from the whole BRGM sheet, not this formation:
  // filter by age coherence before merging to limit inter-formation bleeding
  // (e.g. Jurassic ammonites shown on a Cambrian formation from the same sheet).
  const age = formationAge(notation, descr)
  const fromDescr = age.source === 'descr' ? age.unit : null
  const enrichedRaw = filterFossilsByAge(
    await getEnrichedFossils(sheet?.sheet ?? '', notation),
    fromDescr?.startMa ?? geo.ageStartMa,
    fromDescr?.endMa ?? geo.ageEndMa
  )
  const rawFossils = mergeFossils(extracted, enrichedRaw)
  // Absolute rule: no fossils in crystalline rocks (magmatic AND metamorphic,
  // since heat/pressure destroys all organic matter) nor in formations older than
  // the Cambrian (no complex fossilizable life). When in doubt, hide rather
  // than show out of excessive reverse caution.
  const isPrecambrian = geo.ere === 'Précambrien' || geo.periode === 'Briovérien'
  const rockType = rockTypeOf(notation, descr)
  // Same colour as the map: the ICS unit of the formation, neutral when undated.
  const ageColor = age.unit?.color ?? '#CCCCCC'
  const isCrystallineNotation =
    geo.periode === 'Roches cristallines' || (rockType !== null && rockType !== 'volcanique')
  const { getRockInfo } = await getMineralData()
  const lithoTypes = lithology.map((l) => getRockInfo(l)?.type ?? 'unknown')
  const hasCrystallineLitho = lithoTypes.some((t) => t === 'magmatique' || t === 'metamorphique')
  const noFossils = isPrecambrian || isCrystallineNotation || hasCrystallineLitho
  const { merged: fossils, enrichedSet } = noFossils
    ? { merged: {} as FossilGroups, enrichedSet: new Set<string>() }
    : rawFossils
  // Most-specific keys first: insertion order not reliable for matching priority.
  // b1G/b2G before b1/b2: startsWith('b1') also matches 'b1G', so the longer,
  // more specific key must win or Normandie grès formations get the wrong rock.
  const OVERRIDE_KEY_ORDER = ['b1Ph', 'b1S', 'b1G', 'b1', 'b2G', 'b2'] as const
  const overrideKey = OVERRIDE_KEY_ORDER.find((k) => notation.startsWith(k))
  const { FORMATION_IMAGE_OVERRIDES } = await getMineralData()
  const rock = overrideKey
    ? { image: FORMATION_IMAGE_OVERRIDES[overrideKey]!.image, name: overrideKey }
    : await findRockImage(lithology)

  const wikiUrl = geo.wikiSlug
    ? `https://fr.wikipedia.org/wiki/${encodeURIComponent(geo.wikiSlug)}`
    : ''

  const petrographyHtml = await renderPetrographySection(lithology)

  return `
    <button class="detail-panel-close" aria-label="Fermer">&times;</button>
    <div class="detail-panel-content">
      <div class="popup-age-bar" style="background-color: ${escapeHtml(ageColor)}"></div>
      ${rock ? `<div class="detail-panel-hero"><img src="${escapeHtml(rock.image)}" alt="Échantillon de ${escapeHtml(rock.name)}" loading="lazy" onerror="this.closest('.detail-panel-hero').remove()"></div>` : ''}
      <h3 class="detail-panel-title" id="detail-panel-title">${escapeHtml(displayNotation(notation))}</h3>
      ${renderAgeSection(geo, notation, descr, sheet)}
      ${petrographyHtml}
      ${descr ? `<div class="detail-panel-section"><strong>Description BRGM</strong><p class="detail-panel-descr">${escapeHtml(descr)}</p></div>` : ''}
      ${lithology.length > 0 ? `<div class="detail-panel-section"><strong>Lithologie</strong><div class="popup-tags">${renderTags(lithology, 'tag-litho', LITHO_WIKI_SLUGS)}</div></div>` : ''}
      ${
        Object.keys(fossils).some((g) => g !== 'genres')
          ? `
        <div class="detail-panel-section">
          <strong>Fossiles</strong>
          ${Object.entries(fossils)
            .filter(([group]) => group !== 'genres')
            .map(
              ([group, terms]) => `
            <div class="fossil-group">
              <span class="fossil-group-label">${escapeHtml(group)}</span>
              <div class="popup-tags">${renderTags(terms, 'tag-fossil', FOSSIL_TERM_WIKI_SLUGS, enrichedSet)}</div>
            </div>
          `
            )
            .join('')}
          ${enrichedSet.size > 0 ? `<p class="fossil-inferred-note">Termes en pointillés : données notices BRGM</p>` : ''}
        </div>
      `
          : ''
      }
      <div class="detail-panel-links">
        <strong>Liens externes</strong>
        ${wikiUrl ? `<a href="${wikiUrl}" target="_blank" rel="noopener noreferrer">Wikipedia FR</a>` : ''}
        ${sheet ? `<a href="${escapeHtml(sheet.url)}" target="_blank" rel="noopener noreferrer">Notice de la feuille ${escapeHtml(sheet.sheet)} (PDF BRGM)</a>` : ''}
      </div>
      <p class="popup-source">Source : BD Charm-50 © BRGM, <a href="https://www.etalab.gouv.fr/licence-ouverte-open-licence" target="_blank" rel="noopener noreferrer">Données libres – Licence Etalab 2.0</a></p>
      ${petrographyHtml ? `<p class="popup-source">Composition type : valeurs indicatives de référence, non issues du BRGM.</p>` : ''}
    </div>
  `
}

let panelEl: HTMLElement | null = null
let closeCallback: (() => void) | null = null
let triggerEl: HTMLElement | null = null
let removeTrapFocus: (() => void) | null = null

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

function trapFocus(panel: HTMLElement): () => void {
  const handler = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const els = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)]
    if (els.length === 0) return
    const first = els[0]!,
      last = els[els.length - 1]!
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
  panel.addEventListener('keydown', handler)
  return () => panel.removeEventListener('keydown', handler)
}

function getOrCreatePanel(): HTMLElement {
  if (panelEl) return panelEl
  panelEl = document.createElement('div')
  panelEl.className = 'detail-panel'
  panelEl.setAttribute('role', 'dialog')
  panelEl.setAttribute('aria-modal', 'true')
  panelEl.setAttribute('aria-labelledby', 'detail-panel-title')
  // One permanent listener: it must survive Tab and every re-render.
  panelEl.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && panelEl?.classList.contains('open')) {
      e.stopPropagation()
      closeDetailPanel()
    }
  })
  document.getElementById('map')!.appendChild(panelEl)
  return panelEl
}

// Incremented on every open: a slower earlier render must not overwrite the
// content of a more recent one.
let openSeq = 0

export function openDetailPanel(
  feature: FeatureLike,
  trigger?: HTMLElement,
  lngLat?: { lng: number; lat: number }
): void {
  triggerEl =
    trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)

  const seq = ++openSeq
  const panel = getOrCreatePanel()

  // Show panel immediately with a loading skeleton so the transition starts right away
  panel.innerHTML = `<button class="detail-panel-close" aria-label="Fermer">&times;</button><div class="detail-panel-content detail-panel-loading"></div>`
  // Force reflow before adding .open for transition
  void panel.offsetHeight
  panel.classList.add('open')

  const closeBtn = panel.querySelector<HTMLElement>('.detail-panel-close')
  if (closeBtn) {
    closeBtn.addEventListener('click', () => closeDetailPanel(), { once: true })
    closeBtn.focus()
  }

  if (removeTrapFocus) removeTrapFocus()
  removeTrapFocus = trapFocus(panel)

  renderDetailContent(feature, lngLat).then((html) => {
    // Only update if the panel is still open and no newer open replaced this one
    if (seq === openSeq && panel.classList.contains('open')) {
      panel.innerHTML = html
      const closeBtnFull = panel.querySelector<HTMLElement>('.detail-panel-close')
      if (closeBtnFull) {
        closeBtnFull.addEventListener('click', () => closeDetailPanel(), { once: true })
      }
      if (removeTrapFocus) removeTrapFocus()
      removeTrapFocus = trapFocus(panel)
    }
  })
}

export function closeDetailPanel(): void {
  if (removeTrapFocus) {
    removeTrapFocus()
    removeTrapFocus = null
  }
  if (panelEl) {
    panelEl.classList.remove('open')
  }
  if (triggerEl) {
    triggerEl.focus()
    triggerEl = null
  }
  if (closeCallback) {
    closeCallback()
  }
}

export function setupDetailPanel(map: maplibregl.Map, onClose: () => void): void {
  closeCallback = onClose

  // Close panel when clicking on map (not on a geology feature)
  // In local mode, the WMS click handler in info-panel manages the panel
  map.on('click', (e) => {
    if (store.getState().mode === 'local') return
    if (isRasterRegion(store.getState().regionId)) return
    const currentRegion = getCurrentRegionId()
    const activeRegionIds =
      currentRegion === 'france'
        ? DATA_REGIONS.map((r) => r.id)
        : currentRegion
          ? [currentRegion]
          : []
    const existing = (prefix: string): string[] =>
      activeRegionIds.map((rid) => `${prefix}__${rid}`).filter((id) => map.getLayer(id))
    const query = (layers: string[]) =>
      layers.length > 0 ? map.queryRenderedFeatures(e.point, { layers }) : []
    const features = query(existing('geology-fill'))
    const dipFeatures = query(existing('dip-points'))
    if (features.length === 0 && dipFeatures.length === 0) {
      closeDetailPanel()
    }
  })

  bus.on('mode:change', () => {
    closeDetailPanel()
  })

  // Raster territories have no queryable formation: drop any open sheet.
  bus.on('region:loaded', () => {
    if (isRasterRegion(store.getState().regionId) && panelEl?.classList.contains('open')) {
      closeDetailPanel()
    }
  })

  // A region change moves the map: the open formation is no longer in view.
  document.addEventListener('regionchange', () => {
    if (panelEl?.classList.contains('open')) closeDetailPanel()
  })
}
