// Calcul des fractions feuille x région : construction des commandes GDAL et parsing, E/S injectées.
import { fractionSql } from './regions.mjs'

export function convertEnv(env) {
  return { ...env, SKIP_TILES: '1', ONLY_LAYERS: 'S_FGEOL' }
}

export function ogrCommands({ layer, source, gpkg, sheets }) {
  return {
    load: ['-f', 'GPKG', '-makevalid', '-nln', layer, gpkg, source],
    sheets: ['-f', 'GPKG', '-update', '-nln', 'sheets', gpkg, sheets],
    query: ['-f', 'CSV', '/vsistdout/', gpkg, '-dialect', 'SQLite', '-sql', fractionSql(layer)],
  }
}

// Sortie CSV d'ogr2ogr : en-tete `sheet,fraction`, numéros entre guillemets.
export function parseFractionOutput(text, region) {
  const [header, ...lines] = text.split('\n')
  if (header.trim() !== 'sheet,fraction') {
    throw new Error(`en-tete ogr2ogr invalide : "${header}" (attendu "sheet,fraction")`)
  }
  return lines
    .filter((l) => l.trim() !== '')
    .map((l) => {
      const parts = l.split(',')
      if (parts.length !== 2) throw new Error(`ligne ogr2ogr invalide : "${l}"`)
      const fraction = Number(parts[1])
      if (parts[1].trim() === '' || !Number.isFinite(fraction)) {
        throw new Error(`fraction invalide dans la ligne : "${l}"`)
      }
      return { sheet: parts[0].replace(/"/g, ''), region, fraction }
    })
}

/** exec(cmd, args, { capture }) renvoie la sortie standard si capture, sinon rien. */
export function computeRows({ region, layer, source, gpkg, sheets, exec, removeFile }) {
  const cmds = ogrCommands({ layer, source, gpkg, sheets })
  removeFile(gpkg)
  exec('ogr2ogr', cmds.load)
  exec('ogr2ogr', cmds.sheets)
  return parseFractionOutput(exec('ogr2ogr', cmds.query, { capture: true }), region)
}

// convert.sh sort en 0 même quand il saute un département ou ne découpe pas : on lit sa sortie.
export function findConvertWarnings(output) {
  return output.split('\n').filter((l) => l.includes('[warn]') || l.includes('unclipped'))
}

export function assertConvertClean(region, output) {
  const warnings = findConvertWarnings(output)
  if (warnings.length > 0) {
    throw new Error(`convert.sh a signalé des problèmes pour ${region}, fractions non fiables :\n${warnings.join('\n')}`)
  }
}
