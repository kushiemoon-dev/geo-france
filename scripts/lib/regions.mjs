// Rattachement des feuilles 1/50k aux régions : logique pure, sans E/S.

// 1 % de l'aire de la feuille, calibré sur Reims 0132, pays de Bray, 0479, Corse.
export const REGION_MIN_FRACTION = 0.01

// Source unique des 13 régions (même liste que ALL_REGIONS dans scripts/regions.sh).
export const REGION_SLUGS = [
  'auvergne-rhone-alpes', 'bourgogne-franche-comte', 'bretagne', 'centre-val-de-loire', 'corse',
  'grand-est', 'hauts-de-france', 'ile-de-france', 'normandie', 'nouvelle-aquitaine', 'occitanie',
  'pays-de-la-loire', 'provence-alpes-cote-dazur',
]

const CSV_HEADER = 'sheet,region,fraction'
const FRANCE = 'france'

const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0)

export function formatFractionsCsv(rows) {
  const lines = rows
    .filter((r) => Number(r.fraction.toFixed(6)) > 0)
    .sort((a, b) => cmp(a.sheet, b.sheet) || cmp(a.region, b.region))
    .map((r) => `${r.sheet},${r.region},${r.fraction.toFixed(6)}`)
  return [CSV_HEADER, ...lines].join('\n') + '\n'
}

export function parseFractionsCsv(text) {
  const [header, ...lines] = text.split('\n')
  if (header.trim() !== CSV_HEADER) {
    throw new Error(`en-tete CSV invalide : "${header}" (attendu "${CSV_HEADER}")`)
  }
  const seen = new Set()
  return lines
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const parts = l.split(',')
      if (parts.length !== 3) throw new Error(`ligne CSV invalide : "${l}"`)
      const key = `${parts[0]},${parts[1]}`
      if (seen.has(key)) throw new Error(`couple (feuille, région) en double : "${key}"`)
      seen.add(key)
      const fraction = Number(parts[2])
      if (parts[2].trim() === '' || !Number.isFinite(fraction)) {
        throw new Error(`fraction invalide dans la ligne : "${l}"`)
      }
      return { sheet: parts[0], region: parts[1], fraction }
    })
}

// Map feuille -> slugs triés. Toute feuille présente dans rows a une entrée
// (éventuellement []), `france` n'est jamais un rattachement. Une feuille
// absente de rows n'a pas d'entrée : l'appelant fait `get(sheet) ?? []`.
export function assignRegions(rows) {
  const bySheet = new Map()
  for (const { sheet, region, fraction } of rows) {
    if (!bySheet.has(sheet)) bySheet.set(sheet, [])
    if (region !== FRANCE && fraction > 0) bySheet.get(sheet).push({ region, fraction })
  }
  const result = new Map()
  for (const [sheet, list] of bySheet) {
    if (list.length === 0) {
      result.set(sheet, [])
      continue
    }
    let kept = list.filter((r) => r.fraction >= REGION_MIN_FRACTION)
    if (kept.length === 0) {
      const max = list.reduce((a, b) =>
        b.fraction > a.fraction || (b.fraction === a.fraction && cmp(b.region, a.region) < 0) ? b : a)
      kept = [max]
    }
    result.set(sheet, kept.map((r) => r.region).sort(cmp))
  }
  return result
}

export function orphanReason(sheet, rows) {
  const hasLand = rows.some((r) => r.sheet === sheet && r.region === FRANCE && r.fraction > 0)
  return hasLand
    ? 'terre française sans donnée BD Charm-50 dans les 13 régions'
    : 'mer ou étranger, aucune terre française dans l\'emprise'
}

export function sheetsToGeoJson(sheets) {
  return {
    type: 'FeatureCollection',
    features: sheets.map(({ sheet, ring }) => {
      if (ring.length < 3) throw new Error(`anneau invalide pour la feuille ${sheet} : moins de 3 points`)
      const first = ring[0]
      const last = ring[ring.length - 1]
      const closed = first[0] === last[0] && first[1] === last[1]
      return {
        type: 'Feature',
        properties: { sheet },
        geometry: { type: 'Polygon', coordinates: [closed ? ring : [...ring, first]] },
      }
    }),
  }
}

export function fractionSql(layer) {
  return `SELECT s.sheet AS sheet, SUM(ST_Area(ST_Intersection(s.geom, f.geom))) / ST_Area(s.geom) AS fraction
FROM sheets s JOIN ${layer} f ON f.fid IN (SELECT id FROM rtree_${layer}_geom
  WHERE minx <= ST_MaxX(s.geom) AND maxx >= ST_MinX(s.geom) AND miny <= ST_MaxY(s.geom) AND maxy >= ST_MinY(s.geom))
WHERE ST_Intersects(s.geom, f.geom) GROUP BY s.sheet`
}
