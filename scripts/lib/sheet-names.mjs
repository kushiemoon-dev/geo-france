// Display names for BRGM 1/50k sheets: the catalogue stores upper-case names
// without accents and with inconsistent separators.

const PARTICLES = new Set([
  'de', 'du', 'des', 'la', 'le', 'les', 'sur', 'sous', 'en', 'et', 'aux', 'au', 'di', 'del',
])
const ELISION_LETTERS = new Set(['D', 'L'])
const SAINT_ABBREVIATIONS = { ST: 'SAINT', STE: 'SAINTE' }

const titleCase = (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()

function normalizeWord(word, index, tokens, words) {
  const next = tokens[index + 1]
  const previous = tokens[index - 1]
  const isHead = index === 0
  const isAfterElision = previous === "'"

  // An apostrophe followed by a space ("L' X") is a single "' " separator token that
  // never equals "'", so such a word is treated as a plain word. Absent from the catalogue.
  if (next === "'" && ELISION_LETTERS.has(word)) {
    return isHead ? word : word.toLowerCase()
  }
  const expanded =
    !isAfterElision && SAINT_ABBREVIATIONS[word] && next !== undefined && next !== "'"
      ? SAINT_ABBREVIATIONS[word]
      : word
  if (words[expanded]) return words[expanded]
  const lower = expanded.toLowerCase()
  if (!isHead && !isAfterElision && PARTICLES.has(lower)) return lower
  return titleCase(expanded)
}

/**
 * @param {string} sheet 4-digit sheet number
 * @param {string} brgmName decoded name from the catalogue
 * @param {{bySheet: Record<string,string>, words: Record<string,string>, truncated?: string[]}} fixes
 *   `truncated` lists sheets whose catalogue name is cut short; it is not used here, only reported.
 */
export function normalizeSheetName(sheet, brgmName, fixes) {
  if (Object.hasOwn(fixes.bySheet, sheet)) return fixes.bySheet[sheet]

  const cleaned = brgmName.replace(/\s+/g, ' ').trim().replace(/ ?- ?/g, '-')
  // Odd indexes are separators (kept), even indexes are words.
  const tokens = cleaned.split(/([-\s']+)/)
  return tokens
    .map((token, i) => (i % 2 === 1 ? token : normalizeWord(token, i, tokens, fixes.words)))
    .join('')
}
