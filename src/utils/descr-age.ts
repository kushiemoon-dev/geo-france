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

// "wurmiens", "rissienne", "mindelien": adjectives of the Alpine glacial stages.
const GLACIAL_ADJECTIVE = /^(wurm|riss|mindel)ien(?:ne)?s?$/

function lookup(token: string) {
  const unqualified = token.replace(QUALIFIER, '')
  return (
    STRATI_TERMS[token] ??
    STRATI_TERMS[unqualified] ??
    STRATI_TERMS[unqualified.replace(GLACIAL_ADJECTIVE, '$1')]
  )
}

type Term = (typeof STRATI_TERMS)[string]

type Prefix = 'ante' | 'pre' | 'post'

const isPrefix = (word: string | undefined): word is Prefix =>
  word === 'ante' || word === 'pre' || word === 'post'

// "anté-"/"pré-" take the age away; "post-" only turns Würm into the Holocene.
function applyPrefix(prefix: Prefix | undefined, term: Term): Term | null {
  if (prefix === 'ante' || prefix === 'pre') return null
  return prefix === 'post' && term === STRATI_TERMS['wurm'] ? STRATI_TERMS['holocene']! : term
}

// A prefix glued to its term: "antewurmiens" (any term), "postwurmiens" (Würm
// only). Never "pre": "precambrien" is a stage, not "pre" + "cambrien".
function gluedPrefix(
  word: string,
  read: (rest: string) => Term | undefined
): { prefix: Prefix; term: Term } | undefined {
  const rest = word.slice(4)
  const term = /^(ante|post)./.test(word) ? read(rest) : undefined
  if (!term) return undefined
  if (word.startsWith('ante')) return { prefix: 'ante', term }
  return term === STRATI_TERMS['wurm'] ? { prefix: 'post', term } : undefined
}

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

// A token of a mention: a term, null for a prefixed term without age
// ("ante saalien"), undefined when unrecognised. `previous` may be a prefix.
function readMentionToken(token: string, previous: string | undefined): Term | null | undefined {
  if (isPrefix(token)) return undefined
  // "eocene ante" (before "-priabonien"): the prefix belongs to the next token.
  const term = lookup(token) ?? lookup(token.replace(/ (?:ante|pre|post)$/, ''))
  if (term) return applyPrefix(isPrefix(previous) ? previous : undefined, term)
  const spaced = /^(ante|pre|post) (.+)$/.exec(token)
  const spacedTerm = spaced ? lookup(spaced[2]!) : undefined
  if (spaced && spacedTerm) {
    if (spaced[1] !== 'post') return null
    // "(Post Viseen)" stays unrecognised here and is read by scanDescrAge.
    return spacedTerm === STRATI_TERMS['wurm'] ? STRATI_TERMS['holocene']! : undefined
  }
  const glued = gluedPrefix(token, lookup)
  return glued ? applyPrefix(glued.prefix, glued.term) : undefined
}

// A qualifier on a stage ("moyen", "superieur") is dropped: the whole stage is
// kept. Alternatives ("X ou Y") give no bounds: only the BRGM text is shown.
function parseMention(label: string): DescrAge | null {
  const normalized = normalize(label)
  if (normalized.startsWith('ou ')) return null
  const tokens = normalized.split(/\s*-\s*|\s+(?:a|et|ou)\s+|\s*[,:;]\s*/)
  // The prefix is the last word before the hyphen: "parfois ante-rissiennes".
  const read = tokens.map((token, i) => readMentionToken(token, tokens[i - 1]?.split(' ').at(-1)))
  const terms = read.filter((t): t is Term => t != null)
  if (terms.length > 0) {
    // An alternative gives no bounds, even when one side is prefixed: "ante-Würm ou Würm".
    const sides = read.filter((t) => t !== undefined)
    if (sides.length > 1 && /\s+ou\s+/.test(normalized)) return { label }
    return { label, ...mergeTerms(terms) }
  }
  if (read.includes(null)) return { label }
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
    start: m.index,
    end: m.index + m[0].length,
  }))
  const readForms = (word: string) =>
    forms(word)
      .map(lookup)
      .find((t) => t !== undefined)
  // The letter token before a term, skipping ")": "(ante-)rissienne". A "("
  // opens a new mention, so "Pré (Cambrien)" has no prefix.
  const prefixBefore = (i: number) => {
    let j = i - 1
    while (tokens[j]?.raw === ')') j--
    const word = tokens[j]?.word
    return isPrefix(word) ? { prefix: word, start: tokens[j]!.start } : undefined
  }
  const found: { raw: string; term: Term | null }[] = []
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
    term ??= readForms(word)
    let prefixed = term ? prefixBefore(i) : undefined
    if (!term) {
      const glued = gluedPrefix(word, readForms)
      term = glued?.term
      prefixed = glued && { prefix: glued.prefix, start: tokens[i]!.start }
    }
    if (term) {
      const shownTokens = tokens.slice(i, i + (used === 3 ? 2 : used))
      const applied = applyPrefix(prefixed?.prefix, term)
      // A prefix that changes the age stays in the label: "post-wurmiens".
      const raw =
        prefixed && applied !== term
          ? descr.slice(prefixed.start, shownTokens.at(-1)!.end).replace(/[()]/g, '')
          : shownTokens.map((t) => t.raw).join(' ')
      found.push({ raw, term: applied })
      i += used - 1
    }
  }
  if (found.length === 0) return null
  const joined = found.map((f) => f.raw).join(', ')
  const label = joined.charAt(0).toUpperCase() + joined.slice(1)
  const dated = found.flatMap((f) => (f.term ? [f.term] : []))
  // A term repeated in the text counts once ("post-wurmiennes ... Holocene"), and
  // so does a synonym with the same bounds (Würm and Weichselien).
  const distinct = dated.filter(
    (t, i) =>
      dated.findIndex((u) => u.ageStartMa === t.ageStartMa && u.ageEndMa === t.ageEndMa) === i
  )
  return distinct.length > 0 ? { label, ...mergeTerms(distinct) } : { label }
}
