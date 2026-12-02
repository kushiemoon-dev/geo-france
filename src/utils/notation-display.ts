/**
 * Display-only conversion of BRGM Symbol font glyphs to Greek letters.
 *
 * BRGM notations store Greek letters as Symbol font bytes. Read as windows-1252
 * they show up as Latin accented letters; the same bytes decoded as
 * windows-1253 give the intended Greek letters. This maps 0xC1-0xD9 (except
 * 0xD2) and 0xE1-0xF9 (except 0xE9).
 *
 * Deliberately excluded: 0xE9 (e acute), which appears in real French names
 * such as "j3bCaVal-Né".
 * Known gap: other bytes (0xA1-0xBF such as the inverted exclamation mark,
 * and u-acute, u-circumflex, u-diaeresis, y-acute, y-diaeresis, A-grave) are
 * left unchanged because no safe Greek mapping exists.
 *
 * Never use the result for classification: geology-data.ts and colors.ts
 * match on the raw bytes.
 */
const GLYPH_TO_GREEK: Readonly<Record<string, string>> = {
  Á: 'Α',
  Â: 'Β',
  Ã: 'Γ',
  Ä: 'Δ',
  Å: 'Ε',
  Æ: 'Ζ',
  Ç: 'Η',
  È: 'Θ',
  É: 'Ι',
  Ê: 'Κ',
  Ë: 'Λ',
  Ì: 'Μ',
  Í: 'Ν',
  Î: 'Ξ',
  Ï: 'Ο',
  Ð: 'Π',
  Ñ: 'Ρ',
  Ó: 'Σ',
  Ô: 'Τ',
  Õ: 'Υ',
  Ö: 'Φ',
  '×': 'Χ',
  Ø: 'Ψ',
  Ù: 'Ω',
  á: 'α',
  â: 'β',
  ã: 'γ',
  ä: 'δ',
  å: 'ε',
  æ: 'ζ',
  ç: 'η',
  è: 'θ',
  ê: 'κ',
  ë: 'λ',
  ì: 'μ',
  í: 'ν',
  î: 'ξ',
  ï: 'ο',
  ð: 'π',
  ñ: 'ρ',
  ò: 'ς',
  ó: 'σ',
  ô: 'τ',
  õ: 'υ',
  ö: 'φ',
  '÷': 'χ',
  ø: 'ψ',
  ù: 'ω',
}

export function displayNotation(raw: string): string {
  return Array.from(raw, (ch) => GLYPH_TO_GREEK[ch] ?? ch).join('')
}
