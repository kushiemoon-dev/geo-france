import {
  classifyNotation,
  extractLithology,
  extractFossils,
  filterFossilsByAge,
  METAMORPHISM_WIKI_SLUGS,
  ERE_WIKI_SLUGS,
  PERIODE_WIKI_SLUGS,
  ETAGE_WIKI_SLUGS,
} from './geology-data.ts'
import type { FossilGroups, GeologyEntry } from './geology-data.ts'
import { getEnrichedFossils, mergeFossils } from './fossils-enriched.ts'
import type { DescrAge } from './descr-age.ts'
import { descrAgeFor, formationAge, type AgeUnit, type FormationAge } from './age-units.ts'
import { rockTypeOf, ROCK_TYPE_INFO, type RockType } from './rock-type.ts'
import { findSheetAtPoint } from './sheet-at-point.ts'
import { displayNotation } from './notation-display.ts'
import { readableName } from './readable-name.ts'
import { formatMa } from './format.ts'
import type { Sheet } from '../config/notices.ts'

// Memoised lazy loaders: these modules are fetched only when a sheet is first built.
let mineralDataCache: Promise<typeof import('./mineral-data.ts')> | null = null
const getMineralData = () => (mineralDataCache ??= import('./mineral-data.ts'))

let noticesCache: Promise<typeof import('../config/notices.ts')> | null = null
const getNotices = () => (noticesCache ??= import('../config/notices.ts'))

const NEUTRAL_COLOR = '#CCCCCC'
// Most specific keys first: startsWith('b1') also matches 'b1G', so the longer
// key must win or Normandy grès formations get the wrong rock.
const OVERRIDE_KEY_ORDER = ['b1Ph', 'b1S', 'b1G', 'b1', 'b2G', 'b2'] as const

const LITHO_PRIORITY = [
  'calcaire', 'craie', 'marne', 'dolomie', 'gres', 'argile', 'sable', 'schiste', 'granite',
  'basalte', 'gneiss', 'micaschiste', 'quartzite', 'ardoise', 'silex', 'rhyolite', 'andesite',
  'dacite', 'phonolite', 'trachyte', 'diorite', 'granodiorite', 'tonalite', 'migmatite',
  'eclogite', 'serpentinite', 'ophite', 'tuf', 'loess', 'limon', 'argilite', 'siltite',
  'grauwacke', 'arkose', 'pelite', 'lumachelle', 'oolite', 'travertin', 'falun', 'radiolarite',
  'gaize', 'meuliere', 'tourbe', 'leucogranite', 'microgranite', 'mylonite', 'corneenne',
  'phyllade', 'ampelite', 'phtanite', 'spilite', 'cinerite', 'trondhjemite', 'tillite',
  'poudingue', 'breche', 'conglomerat', 'alluvion', 'colluvion', 'greze', 'tangue', 'alterite',
] // prettier-ignore

/** A piece of text, linked to Wikipedia when a slug is known. */
export interface TextPart {
  text: string
  slug?: string
}

/** A labelled row: its parts are joined by `separator`. */
export interface AgeRow {
  label: string
  parts: readonly TextPart[]
  separator: string
}

export interface SheetMineral {
  name: string
  percent: string
  pct: number
  color: string
  formula: string
}

export interface SheetRock {
  typeLabel: string
  origin: TextPart | null
  facies: string
  texture: string
  minerals: readonly SheetMineral[]
}

export interface SheetImage {
  src: string
  name: string
  credit: string
}

export interface FormationSheet {
  id: string | number | null
  notation: string
  rawNotation: string
  descr: string
  name: string
  lithoLine: string
  unit: AgeUnit | null
  color: string
  ageFromBrgm: boolean
  ageRows: readonly AgeRow[]
  ere: string
  periode: string
  startMa: number | null
  endMa: number | null
  sheet: Sheet | null
  rockType: string | null
  rock: SheetRock | null
  image: SheetImage | null
  lithology: readonly string[]
  fossils: Readonly<FossilGroups>
  enrichedTerms: ReadonlySet<string>
  wikiUrl: string
}

const part = (text: string, slug?: string): TextPart => (slug ? { text, slug } : { text })
const row = (label: string, parts: TextPart[], separator = ''): AgeRow => ({
  label,
  parts,
  separator,
})

function eraRow(ere: string, periode: string): AgeRow {
  const parts = [part(ere, ERE_WIKI_SLUGS[ere]), part(periode, PERIODE_WIKI_SLUGS[periode])]
  return row(
    'Ère / période',
    parts.filter((p) => p.text),
    ' / '
  )
}

const absoluteAgeRow = (start: number, end: number): AgeRow =>
  row('Âge absolu', [part(formatMa(start, end))])

// Age rows, from the most reliable source: the age written by the BRGM in
// DESCR, then the classification of the notation (said so), else nothing is
// invented. A BRGM age without bounds ("Varisque", "anté-Würm") follows the
// notation rows, as the map colour does.
function buildAgeRows(geo: GeologyEntry, age: DescrAge | null): AgeRow[] {
  const brgm = age ? [row('Âge (texte BRGM)', [part(age.label)])] : []
  if (age?.ageStartMa != null && age.ageEndMa != null) {
    const era = age.ere ? [eraRow(age.ere, age.periode ?? '')] : []
    return [...era, absoluteAgeRow(age.ageStartMa, age.ageEndMa), ...brgm]
  }
  if (!geo.ere) return age ? brgm : [row('Âge', [part('non renseigné par le BRGM')])]

  const rows = [eraRow(geo.ere, geo.periode)]
  const period = [part(geo.systeme), part(geo.etage, ETAGE_WIKI_SLUGS[geo.etage])].filter(
    (p) => p.text
  )
  if (period.length > 0) rows.push(row('Période', period, ' – '))
  if (geo.ageStartMa != null && geo.ageEndMa != null) {
    rows.push(absoluteAgeRow(geo.ageStartMa, geo.ageEndMa))
  }
  rows.push(row('Remarque', [part('âge déduit de la notation BRGM')]))
  return [...rows, ...brgm]
}

async function buildRock(lithology: readonly string[]): Promise<SheetRock | null> {
  const { getRockInfo, getMineralBarColor, getMineralInfo, displayRockType, displayRockOrigin } =
    await getMineralData()
  const seen = new Set<string>()
  for (const litho of lithology) {
    const key = litho.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    const info = getRockInfo(key)
    if (!info) continue
    return {
      typeLabel: `Roche ${displayRockType(info.type)}`,
      origin: info.origin
        ? part(displayRockOrigin(info.origin), METAMORPHISM_WIKI_SLUGS[info.origin])
        : null,
      facies: info.facies ?? '',
      texture: info.texture ?? '',
      minerals: info.minerals.map((m) => ({
        name: m.name.charAt(0).toUpperCase() + m.name.slice(1),
        percent: m.percent,
        pct: parseInt(m.percent, 10),
        color: getMineralBarColor(m.name),
        formula: getMineralInfo(m.name)?.formula ?? '',
      })),
    }
  }
  return null
}

const rank = (name: string): number => {
  const i = LITHO_PRIORITY.indexOf(name.toLowerCase())
  return i === -1 ? LITHO_PRIORITY.length : i
}

async function findImage(
  notation: string,
  lithology: readonly string[]
): Promise<SheetImage | null> {
  const { getRockInfo, hasUsableImage, FORMATION_IMAGE_OVERRIDES } = await getMineralData()
  const overrideKey = OVERRIDE_KEY_ORDER.find((k) => notation.startsWith(k))
  if (overrideKey) {
    const override = FORMATION_IMAGE_OVERRIDES[overrideKey]!
    return { src: override.image, name: overrideKey, credit: override.attribution ?? '' }
  }
  for (const litho of [...lithology].sort((a, b) => rank(a) - rank(b))) {
    const info = getRockInfo(litho)
    if (hasUsableImage(info)) {
      const source = info!.imageSource
      return {
        src: info!.image!,
        name: litho,
        credit: source ? `${source.author}, ${source.license}` : '',
      }
    }
  }
  return null
}

// Absolute rule: no fossils in crystalline rocks (magmatic AND metamorphic, heat
// and pressure destroy all organic matter) nor before the Cambrian. When in
// doubt, hide rather than show.
async function buildFossils(
  notation: string,
  descr: string,
  geo: GeologyEntry,
  age: FormationAge,
  rockType: RockType | null,
  sheet: Sheet | null,
  lithology: readonly string[]
): Promise<{ fossils: FossilGroups; enriched: Set<string> }> {
  const extracted = extractFossils(descr, geo.summary ?? '')
  // The enriched fossils come from the whole BRGM sheet, not this formation:
  // filter by age coherence to limit inter-formation bleeding.
  const fromDescr = age.source === 'descr' ? age.unit : null
  const enriched = filterFossilsByAge(
    await getEnrichedFossils(sheet?.sheet ?? '', notation),
    fromDescr?.startMa ?? geo.ageStartMa,
    fromDescr?.endMa ?? geo.ageEndMa
  )
  const { merged, enrichedSet } = mergeFossils(extracted, enriched)

  const { getRockInfo } = await getMineralData()
  const precambrian = geo.ere === 'Précambrien' || geo.periode === 'Briovérien'
  const crystallineNotation =
    geo.periode === 'Roches cristallines' || (rockType !== null && rockType !== 'volcanique')
  const crystallineLitho = lithology.some((l) => {
    const type = getRockInfo(l)?.type
    return type === 'magmatique' || type === 'metamorphique'
  })
  return precambrian || crystallineNotation || crystallineLitho
    ? { fossils: {}, enriched: new Set() }
    : { fossils: merged, enriched: enrichedSet }
}

/** Everything the formation sheet shows, as plain data (no HTML). */
export async function buildFormationSheet(
  properties: Readonly<Record<string, unknown>>,
  lngLat?: { lng: number; lat: number }
): Promise<FormationSheet> {
  const p = properties
  const rawNotation = String(p['NOTATION'] || p['notation'] || 'N/A')
  const descr = String(p['DESCR'] || p['descr'] || p['DESCRIPTION'] || '')
  // CARTE is constant per department, not a sheet number: the sheet comes from
  // the clicked position.
  const { SHEETS } = await getNotices()
  const sheet = lngLat ? findSheetAtPoint(SHEETS, lngLat.lng, lngLat.lat) : null

  const geo = classifyNotation(rawNotation)
  const age = formationAge(rawNotation, descr)
  const brgmAge = descrAgeFor(rawNotation, descr)
  const lithology = extractLithology(descr)
  const rockType = rockTypeOf(rawNotation, descr)
  const { name, lithoLine } = readableName(descr)
  const shown = displayNotation(rawNotation)
  // Sequential: the three steps share the memoised mineral data, nothing to gain
  // from running them concurrently.
  const { fossils, enriched } = await buildFossils(
    rawNotation,
    descr,
    geo,
    age,
    rockType,
    sheet,
    lithology
  )
  const image = await findImage(rawNotation, lithology)
  const rock = await buildRock(lithology)

  return Object.freeze({
    id: (p['MI_PRINX'] as string | number | undefined) ?? null,
    notation: shown,
    rawNotation,
    descr,
    name: name || geo.periode || shown,
    lithoLine,
    unit: age.unit,
    color: age.unit?.color ?? NEUTRAL_COLOR,
    ageFromBrgm: age.source === 'descr',
    ageRows: buildAgeRows(geo, brgmAge),
    ere: brgmAge?.ere ?? geo.ere,
    periode: brgmAge?.periode ?? geo.periode,
    startMa: brgmAge?.ageStartMa ?? geo.ageStartMa ?? null,
    endMa: brgmAge?.ageEndMa ?? geo.ageEndMa ?? null,
    sheet,
    rockType: rockType ? ROCK_TYPE_INFO[rockType].label : null,
    rock,
    image,
    lithology,
    fossils,
    enrichedTerms: enriched,
    wikiUrl: geo.wikiSlug
      ? `https://fr.wikipedia.org/wiki/${encodeURIComponent(geo.wikiSlug)}`
      : '',
  })
}
