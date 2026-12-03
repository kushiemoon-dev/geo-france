#!/usr/bin/env node
// Usage: node scripts/audit-descr-ages.mjs [data-work dir] [output.md]
// Reads <dir>/<region>/S_FGEOL_annotated.geojson (one feature per line, as GDAL
// writes it) for every region found, no network.
import { createReadStream, existsSync, readdirSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { join } from 'node:path'
import { renderReport, tallyCouples } from './lib/age-coverage.mjs'

const dir = process.argv[2] ?? 'data-work'
const out = process.argv[3] ?? 'docs/descr-age-coverage.md'

async function readProperties(file) {
  const features = []
  const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity })
  for await (const line of lines) {
    if (!/^\{\s*"type"\s*:\s*"Feature"/.test(line)) continue
    features.push(JSON.parse(line.replace(/,$/, '')).properties)
  }
  return features
}

const regions = []
for (const slug of readdirSync(dir).sort()) {
  const file = join(dir, slug, 'S_FGEOL_annotated.geojson')
  if (!existsSync(file)) continue
  regions.push({ slug, bySource: tallyCouples(await readProperties(file)) })
}
writeFileSync(out, renderReport(regions) + '\n')
console.log(`${regions.length} regions written to ${out}`)
