import { LABEL_ONLY_PATTERN, STRATI_TERMS } from './strati-terms.ts'

export interface DescrAge {
  label: string
  ageStartMa?: number
  ageEndMa?: number
  ere?: string
  periode?: string
}

const QUALIFIER = /\s+(?:inferieur|moyen|superieur|probable|probablement|suppose|iv|i{1,3})$/

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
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
