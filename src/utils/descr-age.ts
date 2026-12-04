import { LABEL_ONLY_PATTERN, STRATI_TERMS } from './strati-terms.ts'

export interface DescrAge {
  label: string
  ageStartMa?: number
  ageEndMa?: number
  ere?: string
  periode?: string
}

const QUALIFIER =
  /\s+(?:inferieur|moyen|superieur|probable|probablement|suppose|indifferencie[es]?|basale?|terminale?|sommitale?|iv|i{1,3})$/

function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe')
}

function normalize(text: string): string {
  return fold(text)
    .replace(/["'?]/g, ' ')
    .replace(/\b(inf|moy|sup)\./g, (_m, abbr: string) =>
      abbr === 'inf' ? 'inferieur' : abbr === 'moy' ? 'moyen' : 'superieur'
    )
    .replace(/\s+/g, ' ')
    .trim()
}

function lookup(token: string) {
  return STRATI_TERMS[token] ?? STRATI_TERMS[token.replace(QUALIFIER, '')]
}

type Term = (typeof STRATI_TERMS)[string]

// Two recognized terms of one mention: a term inside the previous one is more
// precise ("cretace superieur-cenomanien" gives the Cenomanien); otherwise they
// are a range ("albien a cenomanien") and the result covers both ends.
function mergeTerms(terms: readonly Term[]): Term {
  return terms.reduce((acc, term) => {
    if (term.ageStartMa <= acc.ageStartMa && term.ageEndMa >= acc.ageEndMa) return term
    const older = term.ageStartMa > acc.ageStartMa ? term : acc
    return {
      ageStartMa: Math.max(acc.ageStartMa, term.ageStartMa),
      ageEndMa: Math.min(acc.ageEndMa, term.ageEndMa),
      ere: older.ere,
      periode: older.periode,
    }
  })
}

// A qualifier on a stage ("moyen", "superieur") is dropped: the whole stage is
// kept. Alternatives ("X ou Y") give no bounds: only the BRGM text is shown.
function parseMention(label: string): DescrAge | null {
  const normalized = normalize(label)
  if (normalized.startsWith('ou ')) return null
  const tokens = normalized.split(/\s*-\s*|\s+(?:a|et|ou)\s+|\s*[,:;]\s*/)
  const terms = tokens.map(lookup).filter((t): t is Term => t !== undefined)
  if (terms.length > 0) {
    if (terms.length > 1 && /\s+ou\s+/.test(normalized)) return { label }
    return { label, ...mergeTerms(terms) }
  }
  return LABEL_ONLY_PATTERN.test(normalized) ? { label } : null
}

// First mention with bounds wins; a label-only mention (radiometric date,
// orogeny) is kept as fallback when no mention gives bounds.
export function parseDescrAge(descr: string): DescrAge | null {
  const mentions = [...descr.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!.trim())
  const ages = mentions.map(parseMention).filter((a): a is DescrAge => a !== null)
  return ages.find((a) => a.ageStartMa !== undefined) ?? ages[0] ?? null
}

// Words after which a stage name belongs to a cited element, not to the formation.
const CITED =
  /^(?:galets?|blocs?|elements?|debris|fragments?|remanie\w*|remaniements?|alterites?|alteration|apports?|substrat\w*)$/
const MAX_CITED_WORDS = 6

// Candidate spellings of a word, to match plural and adjective forms
// ("weichseliens", "pleistocenes", "cretaces") against the noun keys.
function forms(word: string): string[] {
  const out = [word, word.replace(/s$/, '')]
  if (/iennes?$|iens$/.test(word)) out.push(word.replace(/iennes?$|iens$/, 'ien'))
  if (/enes$/.test(word)) out.push(word.replace(/enes$/, 'ene'))
  if (/aires$/.test(word)) out.push(word.replace(/aires$/, 'aire'))
  if (/ees?$|es$/.test(word)) out.push(word.replace(/ees?$|es$/, 'e'))
  return out
}

const SERIES = { sup: 'superieur', moy: 'moyen', inf: 'inferieur' } as const

// Stage names written in the text, outside parentheses (noun or adjective).
// Names inside a cited element ("galets de calcaires bathoniens") are ignored.
export function scanDescrAge(descr: string): DescrAge | null {
  const tokens = [...descr.matchAll(/\p{L}+|[,;.:()]/gu)].map((m) => ({
    raw: m[0],
    word: fold(m[0]),
  }))
  const found: { raw: string; term: Term }[] = []
  let skip = 0
  for (let i = 0; i < tokens.length; i++) {
    const { raw, word } = tokens[i]!
    if (!/^\p{L}/u.test(raw)) {
      skip = 0
      continue
    }
    if (skip > 0) {
      skip--
      continue
    }
    if (CITED.test(word)) {
      skip = MAX_CITED_WORDS
      continue
    }
    // "cretace superieur", "cretace sup." : try the word pair before the word alone.
    const next = tokens[i + 1]
    const abbreviated = next !== undefined && next.word in SERIES && tokens[i + 2]?.raw === '.'
    const second = abbreviated ? SERIES[next.word as keyof typeof SERIES] : next?.word
    const pairLength = abbreviated ? 3 : 2
    let term: Term | undefined
    let used = 1
    for (const f of forms(word)) {
      const pair = second ? STRATI_TERMS[`${f} ${second}`] : undefined
      if (pair) {
        term = pair
        used = pairLength
        break
      }
    }
    for (const f of forms(word)) {
      if (term) break
      term = lookup(f)
    }
    if (term) {
      const shown = tokens.slice(i, i + (used === 3 ? 2 : used)).map((t) => t.raw)
      found.push({ raw: shown.join(' '), term })
      i += used - 1
    }
  }
  if (found.length === 0) return null
  const label = found.map((f) => f.raw).join(', ')
  return {
    label: label.charAt(0).toUpperCase() + label.slice(1),
    ...mergeTerms(found.map((f) => f.term)),
  }
}
