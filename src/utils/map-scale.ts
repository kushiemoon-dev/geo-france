const EARTH_CIRCUMFERENCE_M = 40075016.686
const TILE_SIZE_PX = 512

export interface MapScale {
  px: number
  label: string
}

/** Scale bar length (round 1, 2 or 5 steps) at a latitude and zoom. */
export function mapScale(lat: number, zoom: number, targetPx: number): MapScale {
  const mpp = (EARTH_CIRCUMFERENCE_M * Math.cos((lat * Math.PI) / 180)) / (TILE_SIZE_PX * 2 ** zoom)
  const max = mpp * targetPx
  const pow = 10 ** Math.floor(Math.log10(max))
  const nice = [5, 2, 1].map((n) => n * pow).find((n) => n <= max)!
  return {
    px: nice / mpp,
    label: nice >= 1000 ? `${nice / 1000} km` : `${nice} m`,
  }
}

const degrees = (value: number): string => Math.abs(value).toFixed(4).replace('.', ',')

export function formatCoords(lng: number, lat: number): string {
  return `${degrees(lat)}° ${lat < 0 ? 'S' : 'N'}  ${degrees(lng)}° ${lng < 0 ? 'O' : 'E'}`
}
