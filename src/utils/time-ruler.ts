import type { AgeUnit } from './age-units.ts'
import { formatMa } from './format.ts'

export interface TimeRuler {
  /** Start of the slice along the period, 0 to 1. */
  from: number
  /** Length of the slice, 0 to 1. */
  width: number
  /** The age covers (almost) the whole period. */
  whole: boolean
  startLabel: string
  endLabel: string
  text: string
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max)

const frenchMa = (ma: number): string => `${String(ma).replace('.', ',')} Ma`

/** Where a formation age sits inside its ICS age unit. */
export function timeRuler(
  unit: AgeUnit | null,
  startMa: number | null,
  endMa: number | null
): TimeRuler | null {
  if (!unit || startMa === null || endMa === null) return null
  const span = unit.startMa - unit.endMa
  const from = clamp((unit.startMa - startMa) / span, 0, 1)
  const width = clamp((startMa - endMa) / span, 0, 1 - from)
  const whole = width > 0.97
  return {
    from,
    width,
    whole,
    startLabel: frenchMa(unit.startMa),
    endLabel: frenchMa(unit.endMa),
    text: whole
      ? `Âge compris dans tout le ${unit.label}`
      : `${formatMa(startMa, endMa)}, dans le ${unit.label}`,
  }
}
