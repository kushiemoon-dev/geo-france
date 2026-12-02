// Parsing du catalogue WFS BRGM SCAN_F_GEOL50_CATALOG (GML 3.2, EPSG:4326, axes lat lon).

// Le https est refusé côté BRGM (port 443 fermé) : basculer en changeant cette constante.
export const NOTICE_BASE_URL = 'http://ficheinfoterre.brgm.fr/Notices/'

export const noticeUrl = (sheet) => `${NOTICE_BASE_URL}${sheet}N.pdf`

const NAMED_ENTITIES = { amp: '&', apos: "'", quot: '"', lt: '<', gt: '>' }

// Un seul passage : '&amp;#39;' reste donc '&#39;'.
export function decodeXmlEntities(s) {
  return s.replace(/&(?:#x([0-9a-fA-F]+)|#(\d+)|(amp|apos|quot|lt|gt));/g, (_, hex, dec, name) =>
    name ? NAMED_ENTITIES[name] : String.fromCodePoint(parseInt(hex ?? dec, hex ? 16 : 10)),
  )
}

const round6 = (n) => Math.round(n * 1e6) / 1e6

const MEMBER_RE = /<ms:SCAN_F_GEOL50_CATALOG\b[^>]*>([\s\S]*?)<\/ms:SCAN_F_GEOL50_CATALOG>/g

const tagText = (xml, tag) => {
  const m = xml.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`))
  return m ? m[1] : null
}

function parseMember(xml, index) {
  const label = `membre ${index + 1}`
  const rawNumero = tagText(xml, 'ms:numero')?.trim()
  if (!rawNumero) throw new Error(`${label}: ms:numero manquant`)
  if (!/^\d{1,4}$/.test(rawNumero)) throw new Error(`${label}: ms:numero invalide "${rawNumero}"`)
  const sheet = String(Number(rawNumero)).padStart(4, '0')

  const rawNom = tagText(xml, 'ms:nom')
  if (rawNom === null || rawNom.trim() === '') throw new Error(`feuille ${sheet}: ms:nom manquant`)

  const geom = tagText(xml, 'ms:msGeometry')
  const posList = geom && tagText(geom, 'gml:posList')?.trim()
  if (!posList) throw new Error(`feuille ${sheet}: geometrie (gml:posList) manquante`)

  const values = posList.split(/\s+/).map(Number)
  if (values.length % 2 !== 0 || values.some(Number.isNaN)) {
    throw new Error(`feuille ${sheet}: gml:posList invalide`)
  }
  if (values.length < 8) throw new Error(`feuille ${sheet}: anneau de moins de 4 paires`)
  const ring = []
  for (let i = 0; i < values.length; i += 2) ring.push([values[i + 1], values[i]])

  const lons = ring.map((p) => p[0])
  const lats = ring.map((p) => p[1])
  const bbox = [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)].map(
    round6,
  )

  return { sheet, brgmName: decodeXmlEntities(rawNom).trim(), bbox, ring }
}

export function parseCatalogueGml(gml) {
  const sheets = [...gml.matchAll(MEMBER_RE)].map((m, i) => parseMember(m[1], i))
  if (sheets.length === 0) throw new Error('catalogue vide: aucun membre')
  const seen = new Set()
  for (const { sheet } of sheets) {
    if (seen.has(sheet)) throw new Error(`feuille ${sheet}: numero en double`)
    seen.add(sheet)
  }
  return sheets.sort((a, b) => (a.sheet < b.sheet ? -1 : a.sheet > b.sheet ? 1 : 0))
}

const MEMBER_BLOCK_RE = /<wfs:member>[\s\S]*?<\/wfs:member>/g

// Fusionne des pages WFS en un seul GML valide : en-tete de la 1re page (sans
// timeStamp ni next, numberReturned/numberMatched recalcules), tous les membres, pied de la derniere.
export function mergeCataloguePages(pages) {
  if (!Array.isArray(pages) || pages.length === 0) throw new Error('aucune page a fusionner')
  pages.forEach((p, i) => {
    if (!p.includes('<wfs:FeatureCollection')) throw new Error(`page ${i + 1}: FeatureCollection absente`)
  })
  const first = pages[0]
  const last = pages[pages.length - 1]
  const members = pages.flatMap((p) => p.match(MEMBER_BLOCK_RE) ?? [])
  const firstMember = first.indexOf('<wfs:member>')
  if (firstMember === -1) throw new Error('page 1: aucun membre')
  const lastEnd = last.lastIndexOf('</wfs:member>')
  if (lastEnd === -1) throw new Error('derniere page: aucun membre')
  const header = first
    .slice(0, firstMember)
    .replace(/\s+timeStamp="[^"]*"/, '')
    .replace(/\s+next="[^"]*"/, '')
    .replace(/\s+previous="[^"]*"/, '')
    .replace(/numberReturned="[^"]*"/, `numberReturned="${members.length}"`)
    .replace(/numberMatched="[^"]*"/, `numberMatched="${members.length}"`)
  const footer = last.slice(lastEnd + '</wfs:member>'.length)
  return header + members.join('\n    ') + footer
}
