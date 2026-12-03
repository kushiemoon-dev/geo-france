import type * as maplibregl from 'maplibre-gl'
export type FeatureLike = { properties: Record<string, unknown> }
import { LITHO_WIKI_SLUGS, FOSSIL_TERM_WIKI_SLUGS } from '../utils/geology-data.ts'
import { buildFormationSheet } from '../utils/formation-sheet.ts'
import type { AgeRow, FormationSheet, SheetRock, TextPart } from '../utils/formation-sheet.ts'
import { bus } from '../core/events.ts'
import { store } from '../core/state.ts'
import { getCurrentRegionId } from '../map/region-manager.ts'
import { DATA_REGIONS, isRasterRegion } from '../config/regions.ts'
import { escapeHtml } from '../utils/html.ts'

function renderTags(
  items: readonly string[],
  className: string,
  wikiSlugs?: Record<string, string>,
  enrichedSet?: ReadonlySet<string>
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

function linkOrText({ text, slug }: TextPart): string {
  if (!text) return ''
  if (!slug) return escapeHtml(text)
  const url = `https://fr.wikipedia.org/wiki/${encodeURIComponent(slug)}`
  return `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`
}

function renderAgeRow(row: AgeRow): string {
  return makeRow(row.label, row.parts.map(linkOrText).filter(Boolean).join(row.separator))
}

function renderAgeSection(s: FormationSheet): string {
  const parts = s.ageRows.map(renderAgeRow)

  const sheetHtml = s.sheet
    ? ` (<a href="${escapeHtml(s.sheet.url)}" target="_blank" rel="noopener noreferrer">feuille ${escapeHtml(s.sheet.sheet)} ↗</a>)`
    : ''
  parts.push(makeRow('Code BRGM', `${escapeHtml(s.notation)}${sheetHtml}`))

  if (s.descr) {
    parts.push(makeRow('Formation', escapeHtml(s.descr)))
  }

  return `<div class="detail-section-header">Âge &amp; Stratigraphie</div>${parts.join('')}`
}

function renderPetrographySection(rock: SheetRock | null): string {
  if (!rock) return ''

  const originHtml = rock.origin
    ? rock.origin.slug
      ? ` ${linkOrText(rock.origin)}`
      : ` ${escapeHtml(rock.origin.text)}`
    : ''
  const typeRowHtml = makeRow('Type', `${escapeHtml(rock.typeLabel)}${originHtml}`)

  const otherRows: [string, string][] = []
  if (rock.facies) otherRows.push(['Faciès', rock.facies])
  if (rock.texture) otherRows.push(['Texture', rock.texture])

  const rowsHtml = [
    typeRowHtml,
    ...otherRows.map(([label, value]) => makeRow(label, escapeHtml(value))),
  ].join('')

  const barsHtml = rock.minerals
    .map((m) => {
      const formulaLine = m.formula ? `<div class="mineral-bar-formula">${m.formula}</div>` : ''
      return (
        `<div class="mineral-bar-row">` +
        `<span class="mineral-bar-name">${escapeHtml(m.name)}</span>` +
        `<div class="mineral-bar-track"><div class="mineral-bar-fill" style="width:${m.pct}%;background:${m.color}"></div></div>` +
        `<span class="mineral-bar-pct">${escapeHtml(m.percent)}</span>` +
        `</div>${formulaLine}`
      )
    })
    .join('')

  return `<div class="detail-section-header">Composition type (valeurs indicatives, hors BRGM)</div>${rowsHtml}<div style="margin-top:10px">${barsHtml}</div>`
}

function renderFossilsSection(s: FormationSheet): string {
  const groups = Object.entries(s.fossils).filter(([group]) => group !== 'genres')
  if (groups.length === 0) return ''
  const body = groups
    .map(
      ([group, terms]) => `
            <div class="fossil-group">
              <span class="fossil-group-label">${escapeHtml(group)}</span>
              <div class="popup-tags">${renderTags(terms, 'tag-fossil', FOSSIL_TERM_WIKI_SLUGS, s.enrichedTerms)}</div>
            </div>
          `
    )
    .join('')
  return `
        <div class="detail-panel-section">
          <strong>Fossiles</strong>
          ${body}
          ${s.enrichedTerms.size > 0 ? `<p class="fossil-inferred-note">Termes en pointillés : données notices BRGM</p>` : ''}
        </div>
      `
}

async function renderDetailContent(
  feature: FeatureLike,
  lngLat?: { lng: number; lat: number }
): Promise<string> {
  const s = await buildFormationSheet(feature.properties, lngLat)
  const petrographyHtml = renderPetrographySection(s.rock)

  return `
    <button class="detail-panel-close" aria-label="Fermer">&times;</button>
    <div class="detail-panel-content">
      <div class="popup-age-bar" style="background-color: ${escapeHtml(s.color)}"></div>
      ${s.image ? `<div class="detail-panel-hero"><img src="${escapeHtml(s.image.src)}" alt="Échantillon de ${escapeHtml(s.image.name)}" loading="lazy" onerror="this.closest('.detail-panel-hero').remove()"></div>` : ''}
      <h3 class="detail-panel-title" id="detail-panel-title">${escapeHtml(s.notation)}</h3>
      ${renderAgeSection(s)}
      ${petrographyHtml}
      ${s.descr ? `<div class="detail-panel-section"><strong>Description BRGM</strong><p class="detail-panel-descr">${escapeHtml(s.descr)}</p></div>` : ''}
      ${s.lithology.length > 0 ? `<div class="detail-panel-section"><strong>Lithologie</strong><div class="popup-tags">${renderTags(s.lithology, 'tag-litho', LITHO_WIKI_SLUGS)}</div></div>` : ''}
      ${renderFossilsSection(s)}
      <div class="detail-panel-links">
        <strong>Liens externes</strong>
        ${s.wikiUrl ? `<a href="${s.wikiUrl}" target="_blank" rel="noopener noreferrer">Wikipedia FR</a>` : ''}
        ${s.sheet ? `<a href="${escapeHtml(s.sheet.url)}" target="_blank" rel="noopener noreferrer">Notice de la feuille ${escapeHtml(s.sheet.sheet)} (PDF BRGM)</a>` : ''}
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
