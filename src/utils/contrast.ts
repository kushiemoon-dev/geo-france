const DARK = '#14171a'
const LIGHT = '#ffffff'
const BLACK = '#000000'
const AA_RATIO = 4.5

/** WCAG relative luminance of a `#rrggbb` colour. */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16)
  const channel = (v: number): number => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

/** WCAG contrast ratio between two `#rrggbb` colours (1 to 21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

/**
 * Readable text colour over a `#rrggbb` background: the soft dark or white,
 * whichever contrasts more, and pure black when neither reaches WCAG AA
 * (mid-tone colours such as the Carboniferous green).
 */
export function contrastText(hex: string): string {
  const best = contrastRatio(hex, DARK) >= contrastRatio(hex, LIGHT) ? DARK : LIGHT
  return contrastRatio(hex, best) >= AA_RATIO ? best : BLACK
}
