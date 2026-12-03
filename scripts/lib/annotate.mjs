// Annotation de S_FGEOL avant tippecanoe : ajoute AGE_UNIT et ROCK_TYPE à chaque entité.
// ogr2ogr écrit une entité par ligne ; les autres lignes (en-tête, `]`, `}`) restent intactes.
import { createReadStream, createWriteStream } from 'node:fs'
import { rename, rm } from 'node:fs/promises'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { formationAge } from '../../src/utils/age-units.ts'
import { rockTypeOf } from '../../src/utils/rock-type.ts'

// GDAL versions differ in spacing: `{ "type": "Feature"` or `{"type":"Feature"`.
const FEATURE_START = /^\{\s*"type"\s*:\s*"Feature"/

export function annotateFeatureLine(line) {
  if (!FEATURE_START.test(line)) return line
  const trailing = line.endsWith(',') ? ',' : ''
  const feature = JSON.parse(trailing ? line.slice(0, -1) : line)
  const notation = feature.properties.NOTATION ?? ''
  const descr = feature.properties.DESCR ?? ''
  const ageUnit = formationAge(notation, descr).unit?.key
  const rockType = rockTypeOf(notation, descr)
  if (!ageUnit && !rockType) return line
  const properties = {
    ...feature.properties,
    ...(ageUnit && { AGE_UNIT: ageUnit }),
    ...(rockType && { ROCK_TYPE: rockType }),
  }
  return JSON.stringify({ ...feature, properties }) + trailing
}

// Returns the number of annotated lines. Output goes through a temporary file, then rename.
export async function annotateFile(input, output) {
  const tmp = `${output}.tmp`
  let annotated = 0
  async function* lines() {
    const rl = createInterface({ input: createReadStream(input), crlfDelay: Infinity })
    for await (const line of rl) {
      const out = annotateFeatureLine(line)
      if (out !== line) annotated++
      yield out + '\n'
    }
  }
  try {
    await pipeline(Readable.from(lines()), createWriteStream(tmp))
    await rename(tmp, output)
  } catch (error) {
    await rm(tmp, { force: true })
    throw error
  }
  return annotated
}
