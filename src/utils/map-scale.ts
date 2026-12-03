const EARTH_CIRCUMFERENCE_M = 40075016.686
const TILE_SIZE_PX = 512
const METRES_PER_PIXEL_SCREEN = 0.0002645833 // 96 dpi

export interface MapScale {
  px: number
  label: string
  ratio: string
}

/** Scale bar length (round 1, 2 or 5 steps) and printed ratio at a latitude and zoom. */
export function mapScale(lat: number, zoom: number, targetPx: number): MapScale {
  const mpp = (EARTH_CIRCUMFERENCE_M * Math.cos((lat * Math.PI) / 180)) / (TILE_SIZE_PX * 2 ** zoom)
  const max = mpp * targetPx
  const pow = 10 ** Math.floor(Math.log10(max))
  const nice = [5, 2, 1].map((n) => n * pow).find((n) => n <= max)!
  const ratio = Number((mpp / METRES_PER_PIXEL_SCREEN).toPrecision(2))
  return {
    px: nice / mpp,
    label: nice >= 1000 ? `${nice / 1000} km` : `${nice} m`,
    ratio: `1 : ${ratio.toLocaleString('fr-FR')}`,
  }
}

const degrees = (value: number): string => Math.abs(value).toFixed(4).replace('.', ',')

export function formatCoords(lng: number, lat: number): string {
  return `${degrees(lat)}° ${lat < 0 ? 'S' : 'N'}  ${degrees(lng)}° ${lng < 0 ? 'O' : 'E'}`
}
