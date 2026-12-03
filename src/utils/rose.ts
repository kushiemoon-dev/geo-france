export type LineCoords = readonly (readonly number[])[]

/** Counts of dip azimuths in 36 bins of 10 degrees. */
export function dipBins(dips: readonly { azimut: number }[]): number[] {
  const bins = new Array<number>(36).fill(0)
  for (const { azimut } of dips) {
    bins[Math.floor((((azimut % 360) + 360) % 360) / 10) % 36]!++
  }
  return bins
}

/** Fault segment directions in 18 bins of 10 degrees (modulo 180), weighted by length. */
export function faultBins(lines: readonly LineCoords[]): number[] {
  const bins = new Array<number>(18).fill(0)
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1]!
      const [x1, y1] = line[i]!
      const dx = (x1! - x0!) * Math.cos((y0! * Math.PI) / 180)
      const dy = y1! - y0!
      const azimuth = ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 180
      bins[Math.floor(azimuth / 10) % 18]! += Math.hypot(dx, dy)
    }
  }
  return bins
}

/** Upper median of the usable values (finite, 999 means "unknown" in the BRGM data). */
export function median(values: readonly number[]): number | null {
  const sorted = values.filter((v) => Number.isFinite(v) && v !== 999).sort((a, b) => a - b)
  return sorted.length ? sorted[Math.floor(sorted.length / 2)]! : null
}

/** Index of the largest bin, or -1 when all are empty. */
export function dominantBin(bins: readonly number[]): number {
  const max = Math.max(...bins)
  return max > 0 ? bins.indexOf(max) : -1
}

/** Point at an azimuth (degrees clockwise from north) and radius, y axis pointing down. */
export const polarPoint = (deg: number, r: number): [number, number] => {
  const a = (deg * Math.PI) / 180
  return [r * Math.sin(a), -r * Math.cos(a)]
}

const polar = (deg: number, r: number): string =>
  polarPoint(deg, r)
    .map((v) => v.toFixed(1))
    .join(',')

/** SVG path of a 10 degree wedge (with a small gap on each side) of the given radius. */
export function petalPath(index: number, radius: number): string {
  const r = radius.toFixed(1)
  return `M0,0 L${polar(index * 10 + 0.8, radius)} A${r},${r} 0 0 1 ${polar(index * 10 + 9.2, radius)} Z`
}
