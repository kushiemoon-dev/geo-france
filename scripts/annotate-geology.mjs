// Usage: node scripts/annotate-geology.mjs <S_FGEOL_merged.geojson> <S_FGEOL_annotated.geojson>
import { annotateFile } from './lib/annotate.mjs'

const [input, output] = process.argv.slice(2)
if (!input || !output) {
  console.error('Usage: annotate-geology.mjs <input.geojson> <output.geojson>')
  process.exit(2)
}
const count = await annotateFile(input, output)
console.log(`  [annotate] ${count} features annotated -> ${output}`)
