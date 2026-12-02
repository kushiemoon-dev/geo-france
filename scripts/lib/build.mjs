// Assemblage des entrées de feuilles et du rapport : logique pure, sans E/S.
import { noticeUrl, parseCatalogueGml } from './catalogue.mjs'
import { REGION_MIN_FRACTION, REGION_SLUGS, assignRegions, orphanReason, parseFractionsCsv } from './regions.mjs'
import { buildCoverageReport } from './report.mjs'
import { normalizeSheetName } from './sheet-names.mjs'

export function buildSheetEntries({ catalogueGml, fractionsCsv, fixes, legacy }) {
  const catalogue = parseCatalogueGml(catalogueGml)
  const rows = parseFractionsCsv(fractionsCsv)
  const known = new Set(catalogue.map((s) => s.sheet))
  const badRegion = rows.find((r) => r.region !== 'france' && !REGION_SLUGS.includes(r.region))
  if (badRegion) throw new Error(`région inconnue dans le CSV : "${badRegion.region}"`)
  const stale = rows.find((r) => !known.has(r.sheet))
  if (stale) {
    throw new Error(`fractions pour la feuille ${stale.sheet} absente du catalogue (relancer --compute-fractions)`)
  }
  const assigned = assignRegions(rows)

  const sheets = catalogue.map(({ sheet, brgmName, bbox }) => {
    const regions = assigned.get(sheet) ?? []
    const base = { sheet, name: normalizeSheetName(sheet, brgmName, fixes), brgmName, url: noticeUrl(sheet), regions, bbox }
    return regions.length === 0 ? { ...base, reason: orphanReason(sheet, rows) } : base
  })

  const entries = sheets.map(({ reason, ...entry }) => entry)
  const report = buildCoverageReport({
    sheets,
    legacy,
    truncated: fixes.truncated ?? [],
    threshold: REGION_MIN_FRACTION,
  })
  return { entries, report }
}
