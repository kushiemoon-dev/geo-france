const DARK = '#14171a'
const LIGHT = '#ffffff'

/** Readable text colour (dark or white) over a `#rrggbb` background. */
export function contrastText(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const luminance = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return luminance > 0.58 ? DARK : LIGHT
}
