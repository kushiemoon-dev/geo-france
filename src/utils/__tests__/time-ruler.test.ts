import { describe, it, expect } from 'vitest'
import { AGE_UNITS } from '../age-units.ts'
import { timeRuler } from '../time-ruler.ts'

const carb = AGE_UNITS.find((u) => u.key === 'carbonifere')!

describe('timeRuler', () => {
  it('places a finer age inside its period', () => {
    // Carboniferous: 358.9 to 298.9 Ma. A formation in the first third.
    const ruler = timeRuler(carb, carb.startMa, carb.startMa - 20)
    expect(ruler).not.toBeNull()
    expect(ruler!.from).toBeCloseTo(0)
    expect(ruler!.width).toBeCloseTo(20 / 60)
    expect(ruler!.whole).toBe(false)
    expect(ruler!.startLabel).toBe('358,9 Ma')
    expect(ruler!.endLabel).toBe('298,9 Ma')
    expect(ruler!.text).toBe(`358,9 à 338,9 Ma, dans le ${carb.label}`)
  })

  it('offsets the slice from the start of the period', () => {
    const ruler = timeRuler(carb, carb.startMa - 30, carb.startMa - 45)
    expect(ruler!.from).toBeCloseTo(0.5)
    expect(ruler!.width).toBeCloseTo(0.25)
  })

  it('says the age covers the whole period when it nearly does', () => {
    const ruler = timeRuler(carb, carb.startMa, carb.endMa)
    expect(ruler!.whole).toBe(true)
    expect(ruler!.text).toBe(`Âge compris dans tout le ${carb.label}`)
  })

  it('keeps the slice inside the track when the age overflows the period', () => {
    const ruler = timeRuler(carb, carb.startMa + 100, carb.endMa - 100)
    expect(ruler!.from).toBe(0)
    expect(ruler!.width).toBeLessThanOrEqual(1)
    const late = timeRuler(carb, carb.endMa + 10, carb.endMa - 50)
    expect(late!.from + late!.width).toBeLessThanOrEqual(1 + 1e-9)
  })

  it('returns null without a unit or without bounds', () => {
    expect(timeRuler(null, 300, 200)).toBeNull()
    expect(timeRuler(carb, null, 200)).toBeNull()
    expect(timeRuler(carb, 300, null)).toBeNull()
  })
})
