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

// The most precise term of a mention is the last recognized one:
// "cretace superieur-cenomanien superieur" gives the Cenomanien. A qualifier
// on a stage ("moyen", "superieur") is dropped: the whole stage is kept.
function parseMention(label: string): DescrAge | null {
  const normalized = normalize(label)
  if (normalized.startsWith('ou ')) return null
  const tokens = normalized.split(/\s*-\s*|\s+(?:a|et|ou)\s+|\s*[,:]\s*/)
  for (const token of tokens.reverse()) {
    const term = lookup(token)
    if (term) return { label, ...term }
  }
  return LABEL_ONLY_PATTERN.test(normalized) ? { label } : null
}

export function parseDescrAge(descr: string): DescrAge | null {
  const mentions = [...descr.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!.trim()).reverse()
  for (const mention of mentions) {
    const age = parseMention(mention)
    if (age) return age
  }
  return null
}
