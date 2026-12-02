#!/usr/bin/env node
// Build the sheet/notice data. Un seul mode par appel ; ajouter les nouveaux modes dans MODES.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { writeFile, mkdir, rename, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSheetEntries } from './lib/build.mjs'
import { mergeCataloguePages, parseCatalogueGml } from './lib/catalogue.mjs'
import { assertConvertClean, computeRows, convertEnv } from './lib/compute.mjs'
import { parseArgs } from './lib/cli.mjs'
import { REGION_SLUGS, formatFractionsCsv, parseFractionsCsv, sheetsToGeoJson } from './lib/regions.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const CATALOGUE_BASE_URL =
  'https://geoservices.brgm.fr/geologie?service=WFS&version=2.0.0&request=GetFeature' +
  '&typeNames=ms:SCAN_F_GEOL50_CATALOG&sortBy=numero'
const CATALOGUE_PATH = resolve(ROOT, 'data/brgm-geol50-catalogue.gml')
const FRACTIONS_PATH = resolve(ROOT, 'data/sheet-region-fractions.csv')
const FIXES_PATH = resolve(ROOT, 'scripts/sheet-name-fixes.json')
const LEGACY_PATH = resolve(ROOT, 'data/notices-legacy.json')
const OUT_JSON_PATH = resolve(ROOT, 'src/config/notices.generated.json')
const OUT_REPORT_PATH = resolve(ROOT, 'docs/notices-coverage-report.md')
const WORK_ROOT = resolve(ROOT, 'data-work')
const SHEETS_GEOJSON_PATH = resolve(WORK_ROOT, 'sheets.geojson')
const BORDER_PATH = resolve(ROOT, 'data/france-border.geojson')
const CONVERT_SH = resolve(ROOT, 'scripts/convert.sh')
const FRANCE = 'france'
// Le serveur plafonne à 1000 membres par réponse : on pagine jusqu'à une page plus courte.
const PAGE_SIZE = 1000
const FETCH_TIMEOUT_MS = 60000
const MAX_PAGES = 20

async function fetchPage(startIndex) {
  const url = `${CATALOGUE_BASE_URL}&count=${PAGE_SIZE}&startIndex=${startIndex}`
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) })
  if (res.status !== 200) throw new Error(`Catalogue fetch failed: HTTP ${res.status} for ${url}`)
  const text = Buffer.from(await res.arrayBuffer()).toString('utf8')
  if (!text.includes('<wfs:FeatureCollection')) {
    throw new Error(`Catalogue fetch failed: no wfs:FeatureCollection in response for ${url}`)
  }
  return text
}

async function fetchCatalogue() {
  const pages = []
  for (let i = 0; i < MAX_PAGES; i++) {
    const text = await fetchPage(i * PAGE_SIZE)
    pages.push(text)
    if ((text.match(/<wfs:member>/g) ?? []).length < PAGE_SIZE) break
    if (i === MAX_PAGES - 1) throw new Error('Catalogue fetch failed: too many pages')
  }
  const merged = mergeCataloguePages(pages)
  const sheets = parseCatalogueGml(merged)
  await mkdir(dirname(CATALOGUE_PATH), { recursive: true })
  const tmp = `${CATALOGUE_PATH}.tmp`
  await writeFile(tmp, merged)
  await rename(tmp, CATALOGUE_PATH)
  console.log(`Wrote ${CATALOGUE_PATH} (${Buffer.byteLength(merged)} bytes, ${pages.length} pages, ${sheets.length} sheets)`)
}

async function requireFile(path, hint) {
  if (!existsSync(path)) throw new Error(`Fichier d'entrée manquant : ${path}\n${hint}`)
  return readFile(path, 'utf8')
}

async function writeOut(path, text) {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, text)
  console.log(`Wrote ${path}`)
}

async function generate(args) {
  const fractionsPath = args.fractions ? resolve(args.fractions) : FRACTIONS_PATH
  const catalogueGml = await requireFile(CATALOGUE_PATH, 'Lancer : node scripts/build-notices.mjs --fetch-catalogue')
  const fractionsCsv = await requireFile(fractionsPath, 'Lancer : node scripts/build-notices.mjs --compute-fractions')
  const fixes = JSON.parse(await requireFile(FIXES_PATH, 'Fichier versionné : restaurer scripts/sheet-name-fixes.json'))
  const legacy = JSON.parse(await requireFile(LEGACY_PATH, 'Fichier versionné : restaurer data/notices-legacy.json'))
  const { entries, report } = buildSheetEntries({ catalogueGml, fractionsCsv, fixes, legacy })
  await writeOut(args.outJson ? resolve(args.outJson) : OUT_JSON_PATH, JSON.stringify(entries, null, 2) + '\n')
  await writeOut(args.outReport ? resolve(args.outReport) : OUT_REPORT_PATH, report)
}

function exec(cmd, cmdArgs, { capture = false } = {}) {
  if (!capture) return execFileSync(cmd, cmdArgs, { stdio: 'inherit' })
  return execFileSync(cmd, cmdArgs, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'inherit'] })
}

function computeRegion(region, keepWork) {
  const dir = resolve(WORK_ROOT, region)
  const gpkg = resolve(dir, 'fractions.gpkg')
  const isFrance = region === FRANCE
  if (!isFrance) {
    const res = spawnSync('bash', [CONVERT_SH, region], {
      env: convertEnv(process.env), cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28,
    })
    const output = `${res.stdout ?? ''}${res.stderr ?? ''}`
    process.stdout.write(output)
    if (res.error) throw res.error
    if (res.status !== 0) throw new Error(`convert.sh a échoué pour ${region} (code ${res.status})`)
    assertConvertClean(region, output)
  }
  const source = isFrance ? BORDER_PATH : resolve(dir, 'S_FGEOL_merged.geojson')
  // Une faute dans ONLY_LAYERS ferait sinon passer un échec pour un succès.
  if (!existsSync(source)) throw new Error(`${source} absent après convert.sh pour ${region}`)
  mkdirSync(dir, { recursive: true })
  const rows = computeRows({
    region, layer: isFrance ? 'land' : 'S_FGEOL', source,
    gpkg, sheets: SHEETS_GEOJSON_PATH,
    exec, removeFile: (p) => rmSync(p, { force: true }),
  })
  if (!keepWork) rmSync(dir, { recursive: true, force: true })
  console.log(`${region}: ${rows.length} lignes`)
  return rows
}

async function computeFractions(args) {
  const unknown = args.regions.filter((r) => !REGION_SLUGS.includes(r))
  if (unknown.length > 0) throw new Error(`Région inconnue : ${unknown.join(', ')}`)
  const regions = args.regions.length > 0 ? args.regions : REGION_SLUGS
  const fractionsPath = args.fractions ? resolve(args.fractions) : FRACTIONS_PATH
  const sheets = parseCatalogueGml(
    await requireFile(CATALOGUE_PATH, 'Lancer : node scripts/build-notices.mjs --fetch-catalogue'),
  )
  await writeOut(SHEETS_GEOJSON_PATH, JSON.stringify(sheetsToGeoJson(sheets)))

  // Échec d'une région : l'exception remonte avant toute écriture du CSV.
  const computed = [...regions, FRANCE].flatMap((r) => computeRegion(r, args.keepWork))
  // Un calcul partiel conserve les lignes des régions non recalculées.
  const redone = new Set([...regions, FRANCE])
  const kept = existsSync(fractionsPath)
    ? parseFractionsCsv(await readFile(fractionsPath, 'utf8')).filter((r) => !redone.has(r.region))
    : []
  await writeOut(fractionsPath, formatFractionsCsv([...kept, ...computed]))
  if (!args.keepWork) rmSync(SHEETS_GEOJSON_PATH, { force: true })
}

const MODES = { fetch: fetchCatalogue, compute: computeFractions, generate }

async function main(argv) {
  let args
  try {
    args = parseArgs(argv)
  } catch (err) {
    console.error(err.message)
    console.error('Usage: node scripts/build-notices.mjs [--fetch-catalogue | --compute-fractions [region...] [--keep-work]]')
    console.error('       [--fractions <csv>] [--out-json <path>] [--out-report <path>]')
    return 2
  }
  await MODES[args.mode](args)
  return 0
}

main(process.argv.slice(2)).then(
  (code) => { process.exitCode = code },
  (err) => { console.error(err.message); process.exitCode = 1 },
)
