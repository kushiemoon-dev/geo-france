// The map writes `#z=<zoom>/<lat>/<lng>` itself (MapLibre `hash: 'z'`). The open
// formation adds `&f=<notation>&p=<lat>/<lng>`.
// ponytail: a notation containing "&" or "=" would break the link (none in the
// data on 2026-12-04); encodeURIComponent keeps them apart on writing.

const MIN_ZOOM = 4
const MAX_ZOOM = 16

function params(hash: string): [string, string][] {
  return hash
    .replace(/^#/, '')
    .split('&')
    .filter(Boolean)
    .map((part) => {
      const i = part.indexOf('=')
      return i < 0 ? [part, ''] : [part.slice(0, i), part.slice(i + 1)]
    })
}

const get = (hash: string, name: string): string | undefined =>
  params(hash).find(([key]) => key === name)?.[1]

const parts = (value: string | undefined, count: number): number[] | null => {
  const numbers = value?.split('/').map((n) => (n === '' ? NaN : Number(n)))
  return numbers && numbers.length === count && numbers.every(Number.isFinite) ? numbers : null
}

export function readHashView(hash: string): { zoom: number; lat: number; lng: number } | null {
  const v = parts(get(hash, 'z'), 3)
  if (!v) return null
  const [zoom, lat, lng] = v as [number, number, number]
  const ok = zoom >= MIN_ZOOM && zoom <= MAX_ZOOM && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  return ok ? { zoom, lat, lng } : null
}

export function readFormationParams(hash: string): { f: string; lat: number; lng: number } | null {
  const raw = get(hash, 'f')
  const p = parts(get(hash, 'p'), 2)
  if (raw === undefined || !p) return null
  try {
    return { f: decodeURIComponent(raw), lat: p[0]!, lng: p[1]! }
  } catch {
    return null
  }
}

const round5 = (n: number): string => String(Number(n.toFixed(5)))

/** Sets or removes (null) the formation parameters, keeping the view and the rest. */
export function withFormationParams(
  hash: string,
  formation: { f: string; lat: number; lng: number } | null
): string {
  const kept = params(hash).filter(([key]) => key !== 'f' && key !== 'p')
  const all = kept.map(([k, v]) => (v === '' ? k : `${k}=${v}`))
  if (formation) {
    all.push(
      `f=${encodeURIComponent(formation.f)}`,
      `p=${round5(formation.lat)}/${round5(formation.lng)}`
    )
  }
  return all.length ? `#${all.join('&')}` : ''
}
