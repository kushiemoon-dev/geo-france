const byKey = (key) => (a, b) => (a[key] < b[key] ? -1 : a[key] > b[key] ? 1 : 0)
const cell = (value) => String(value).replace(/\|/g, '\\|')
const list = (items) => (items.length ? [...items].sort().join(', ') : 'aucune')

function table(headers, rows) {
  const line = (cols) => `| ${cols.map(cell).join(' | ')} |`
  return [line(headers), line(headers.map(() => '---')), ...rows.map(line)].join('\n')
}

const tableOrNone = (headers, rows, none) => (rows.length ? table(headers, rows) : none)

function countsSection(sheets) {
  const attached = sheets.filter((s) => s.regions.length > 0)
  const perRegion = new Map()
  for (const s of attached) {
    for (const r of s.regions) perRegion.set(r, (perRegion.get(r) ?? 0) + 1)
  }
  const regionRows = [...perRegion.entries()].sort(([a], [b]) => (a < b ? -1 : 1))
  return [
    table(['Mesure', 'Nombre'], [
      ['Feuilles', sheets.length],
      ['Rattachées à au moins une région', attached.length],
      ['Sans région', sheets.length - attached.length],
      ['Dans plusieurs régions', sheets.filter((s) => s.regions.length > 1).length],
    ]),
    '',
    table(['Région', 'Feuilles'], regionRows),
  ].join('\n')
}

function changesRows(sheets, legacy) {
  const old = new Map(legacy.map((l) => [l.sheet, l.region]))
  return sheets
    .filter((s) => !old.has(s.sheet) || s.regions.length !== 1 || s.regions[0] !== old.get(s.sheet))
    .map((s) => [s.sheet, s.name, old.get(s.sheet) ?? 'absente', list(s.regions)])
}

function truncatedRows(truncated, sheets) {
  const known = new Map(sheets.map((s) => [s.sheet, s]))
  return [...truncated].sort().map((num) => {
    const s = known.get(num)
    if (!s) throw new Error(`nom tronqué pour la feuille inconnue ${num}`)
    return [s.sheet, s.name, s.brgmName]
  })
}

function orphanRows(orphans) {
  return orphans.map((s) => {
    if (!s.reason) throw new Error(`feuille ${s.sheet} sans région ni raison`)
    return [s.sheet, s.name, s.reason]
  })
}

/**
 * sheets: [{ sheet, name, brgmName, regions, reason? }]. `reason` est obligatoire
 * pour une feuille sans région (fournie par l'appelant), sinon erreur.
 * legacy: [{ sheet, name, region }]. truncated: liste de numéros de feuille
 * (chaînes) présents dans `sheets`, sinon erreur. threshold: fraction (0.01 = 1 %).
 */
export function buildCoverageReport({ sheets, legacy, truncated, threshold }) {
  const sorted = [...sheets].sort(byKey('sheet'))
  const orphans = sorted.filter((s) => s.regions.length === 0)
  const multi = sorted.filter((s) => s.regions.length > 1)
  const percent = String(Math.round(threshold * 1000) / 10).replace('.', ',')

  const sections = [
    '# Rapport de couverture des notices',
    `Source : catalogue WFS \`SCAN_F_GEOL50_CATALOG\` (noms et emprises) et BD Charm-50 2019 (polygones \`S_FGEOL\` par région). Une feuille est rattachée à une région quand celle-ci couvre au moins ${percent} % de son aire. Si aucune région n'atteint ce seuil, la feuille va à la région de plus grande fraction.`,
    '## Liens en http',
    'Les liens de notices sont en http : `ficheinfoterre.brgm.fr` refuse le https (port 443 fermé). La bascule se fait en changeant la constante `NOTICE_BASE_URL` dans `scripts/lib/catalogue.mjs`.',
    '## Comptes',
    countsSection(sorted),
    '## Feuilles sans région',
    tableOrNone(
      ['Feuille', 'Nom', 'Raison'],
      orphanRows(orphans),
      'Aucune.',
    ),
    '## Feuilles dans plusieurs régions',
    tableOrNone(
      ['Feuille', 'Nom', 'Régions'],
      multi.map((s) => [s.sheet, s.name, list(s.regions)]),
      'Aucune.',
    ),
    "## Changements par rapport à l'ancienne liste",
    tableOrNone(
      ['Feuille', 'Nom', 'Ancienne région', 'Nouvelles régions'],
      changesRows(sorted, legacy),
      'Aucun.',
    ),
    '## Noms tronqués conservés',
    tableOrNone(['Feuille', 'Nom', 'Nom BRGM'], truncatedRows(truncated, sorted), 'Aucun.'),
  ]
  return sections.join('\n\n') + '\n'
}
