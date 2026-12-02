// Analyse des arguments de build-notices.mjs.
const VALUE_OPTIONS = { '--fractions': 'fractions', '--out-json': 'outJson', '--out-report': 'outReport' }
const MODE_FLAGS = { '--fetch-catalogue': 'fetch', '--compute-fractions': 'compute' }
const ONLY_GENERATE = ['--out-json', '--out-report']

export function parseArgs(argv) {
  const out = { mode: 'generate', regions: [], keepWork: false }
  const used = []
  let modeFlag = null
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (Object.hasOwn(MODE_FLAGS, arg)) {
      if (modeFlag) throw new Error(`un seul mode à la fois : ${modeFlag} et ${arg}`)
      modeFlag = arg
      out.mode = MODE_FLAGS[arg]
      if (out.mode === 'compute') {
        while (i + 1 < argv.length && !argv[i + 1].startsWith('--')) out.regions.push(argv[++i])
      }
    } else if (arg === '--keep-work') {
      out.keepWork = true
      used.push(arg)
    } else if (Object.hasOwn(VALUE_OPTIONS, arg)) {
      const value = argv[++i]
      if (value === undefined || value.startsWith('--')) throw new Error(`${arg} demande une valeur`)
      out[VALUE_OPTIONS[arg]] = value
      used.push(arg)
    } else throw new Error(`option inconnue : ${arg}`)
  }
  const bad = (flag, ok) => used.includes(flag) && out.mode !== ok
  for (const flag of ONLY_GENERATE) {
    if (bad(flag, 'generate')) throw new Error(`${flag} n'est valable qu'en génération`)
  }
  if (bad('--keep-work', 'compute')) throw new Error("--keep-work n'est valable qu'avec --compute-fractions")
  if (out.mode === 'fetch' && used.includes('--fractions')) {
    throw new Error("--fractions n'est pas valable avec --fetch-catalogue")
  }
  out.regions = [...new Set(out.regions)]
  return out
}
