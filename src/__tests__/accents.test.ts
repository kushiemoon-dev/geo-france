import { describe, it, expect } from 'vitest'
import { getRegion } from '../config/regions.ts'

const SOURCES = import.meta.glob<string>(['/src/**/*.ts', '!/src/**/__tests__/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
const REGIONS_SH = import.meta.glob<string>('/scripts/regions.sh', {
  query: '?raw',
  import: 'default',
  eager: true,
})['/scripts/regions.sh']!

// Words that must carry an accent in any displayed string.
const UNACCENTED_WORDS = [
  'Ile-de-France',
  'Rhone',
  "Cote d'Azur",
  'Franche-Comte',
  'Neogene',
  'Paleogene',
  'Paleocene',
  'Eocene',
  'Oligocene',
  'Miocene',
  'Pliocene',
  'Pleistocene',
  'Holocene',
  'Cretace',
  'Devonien',
  'Brioverien',
  'Carbonifere',
  'Mesozoique',
  'Paleozoique',
  'Cenozoique',
  'Precambrien',
  'Proterozoique',
  'Neoproterozoique',
  'Paleoproterozoique',
  'Indetermine',
  'Alterites',
  'Cenomanien',
  'Sinemurien',
  'Ypresien',
  'Lutetien',
  'Barremien',
  'Kimmeridgien',
  'Legende',
  'Periodes',
  'Periode',
  'Etage',
  'Epoque',
  'Magnetite',
  'Pyroxene',
  'Hematite',
  'Cordierite',
  'Metamorphique',
  'Sedimentaire',
  'Sedimentaires',
  'Indifferencie',
  'Superieur',
  'Inferieur',
  'Depots',
  'Formation geologique',
  'Erreur de requete',
]

const FORBIDDEN = new RegExp(
  `(?<![\\p{L}])(?:${UNACCENTED_WORDS.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}])`,
  'iu'
)

// Strings in these positions are code (identifiers, comparisons), not labels.
const TECHNICAL_BEFORE =
  /(?:\b(?:type|origin|id|key|from|import)\s*:?\s*|[=!]==\s*|\bcase\s+|\bimport\(|\bu\()$/

const TS_FILES = [
  'src/config/regions.ts',
  'src/map/overseas.ts',
  'src/map/map-mode.ts',
  'src/utils/colors.ts',
  'src/utils/age-units.ts',
  'src/utils/geology-data.ts',
  'src/utils/strati-terms.ts',
  'src/utils/rock-type.ts',
  'src/utils/mineral-data.ts',
  'src/utils/formation-sheet.ts',
  'src/controls/info-panel.ts',
  'src/ui/console/shell.ts',
  'src/ui/console/search.ts',
  'src/ui/console/settings-page.ts',
  'src/ui/console/sheets-page.ts',
  'src/ui/console/formation-page.ts',
  'src/ui/console/map-note.ts',
  'src/ui/console/instruments/ages.ts',
  'src/ui/console/instruments/formations.ts',
  'src/ui/console/instruments/probe.ts',
  'src/ui/console/instruments/rocks.ts',
  'src/ui/console/instruments/structure.ts',
  'src/ui/console/instruments/availability.ts',
]

function skipComment(src: string, i: number): number {
  if (src.startsWith('//', i)) {
    const end = src.indexOf('\n', i)
    return end === -1 ? src.length : end
  }
  const end = src.indexOf('*/', i + 2)
  return end === -1 ? src.length : end + 2
}

// A "/" after one of these characters starts a regex literal, not a division.
function skipRegex(src: string, start: number): number {
  let i = start + 1
  let inClass = false
  while (i < src.length && src[i] !== '\n') {
    const c = src[i]!
    if (c === '\\') i++
    else if (c === '[') inClass = true
    else if (c === ']') inClass = false
    else if (c === '/' && !inClass) return i + 1
    i++
  }
  return start + 1
}

function startsRegex(src: string, i: number): boolean {
  const prev = src.slice(0, i).trimEnd().slice(-1)
  return prev === '' || '(,=:[!&|?{};'.includes(prev)
}

function readString(src: string, start: number): { text: string; end: number } {
  const quote = src[start]!
  let i = start + 1
  while (i < src.length && src[i] !== quote) i += src[i] === '\\' ? 2 : 1
  return { text: src.slice(start + 1, i), end: i + 1 }
}

// Lowercase slugs ('cretace', 'pyroxene') are lookup keys, except mineral names
// of the rock database (`name: '...'`), which are displayed.
function isTechnical(text: string, before: string): boolean {
  if (/\bname:\s*$/.test(before)) return false
  return TECHNICAL_BEFORE.test(before) || /^[a-z][a-z-]*$/.test(text)
}

// Displayed candidates: quoted strings that are not comments, not object keys
// and not in a technical position.
export function displayedStrings(src: string): string[] {
  const out: string[] = []
  let i = 0
  while (i < src.length) {
    const c = src[i]!
    if (c === '/' && (src[i + 1] === '/' || src[i + 1] === '*')) {
      i = skipComment(src, i)
    } else if (c === '/' && startsRegex(src, i)) {
      i = skipRegex(src, i)
    } else if (c === '"' || c === "'" || c === '`') {
      const { text, end } = readString(src, i)
      const isKey = /^\s*:/.test(src.slice(end, end + 8))
      const before = src.slice(Math.max(0, i - 14), i)
      if (!isKey && !isTechnical(text, before)) out.push(text)
      i = end
    } else {
      i++
    }
  }
  return out
}

function offenders(file: string, strings: string[]): string[] {
  return strings.filter((s) => FORBIDDEN.test(s)).map((s) => `${file}: ${s.slice(0, 80)}`)
}

describe('displayedStrings', () => {
  it('ignores comments, object keys and technical positions', () => {
    const src = [
      "// d'age Cretace",
      "const a = { Cretace: 'x', 'Devonien': 1 }",
      "const b = { type: 'metamorphique', id: 'Neogene' }",
      "if (x === 'Mesozoique') {}",
      "const c = 'Mesozoique'",
      "const d = x.replace(/['x]/g, 'y') + 'Ile-de-France'",
      "const e = { name: 'pyroxene' }, f = 'pyroxene'",
    ].join('\n')
    expect(displayedStrings(src)).toEqual(['Mesozoique', 'Ile-de-France', 'pyroxene'])
  })
})

describe('French accents on displayed labels', () => {
  it.each(TS_FILES)('%s has no unaccented displayed label', (file) => {
    const src = SOURCES[`/${file}`] ?? ''
    expect(offenders(file, displayedStrings(src))).toEqual([])
  })

  it('covers every src module that holds a displayed label', () => {
    const labelled = Object.entries(SOURCES)
      .filter(([file, src]) => offenders(file, displayedStrings(src)).length > 0)
      .map(([file]) => file)
    expect(labelled).toEqual([])
  })

  it('has accented REGION_NAMES in scripts/regions.sh', () => {
    const lines = REGIONS_SH.split('\n')
    const names = lines
      .filter((l) => l.startsWith('REGION_NAMES['))
      .map((l) => l.slice(l.indexOf('=') + 1))
    expect(names.length).toBeGreaterThan(0)
    expect(names.filter((n) => FORBIDDEN.test(n))).toEqual([])
  })

  it('displays Île-de-France with its accent while keeping the slug', () => {
    expect(getRegion('ile-de-france')?.name).toBe('Île-de-France')
    expect(getRegion('provence-alpes-cote-dazur')?.name).toBe("Provence-Alpes-Côte d'Azur")
  })
})
