// ICS age units (colours from the CCGM 2023 chart) and the age of a formation.
// Bounds in Ma, startMa is the OLDER bound. Bounds follow strati-terms.ts.
import { parseDescrAge, scanDescrAge, type DescrAge } from './descr-age.ts'
import { classifyNotation } from './geology-data.ts'

export interface AgeUnit {
  key: string
  label: string
  color: string
  startMa: number
  endMa: number
  parent?: string
}

const u = (
  key: string,
  label: string,
  color: string,
  startMa: number,
  endMa: number,
  parent?: string
): AgeUnit =>
  parent ? { key, label, color, startMa, endMa, parent } : { key, label, color, startMa, endMa }

// Youngest to oldest
export const AGE_UNITS: readonly AgeUnit[] = [
  u('holocene', 'Holocène', '#FEF2E0', 0.0117, 0, 'quaternaire'),
  u('pleistocene', 'Pléistocène', '#FFF2AE', 2.58, 0.0117, 'quaternaire'),
  u('quaternaire', 'Quaternaire', '#F9F97F', 2.58, 0),
  u('pliocene', 'Pliocène', '#FFFF99', 5.333, 2.58, 'neogene'),
  u('miocene', 'Miocène', '#FFFF00', 23.03, 5.333, 'neogene'),
  u('neogene', 'Néogène', '#FFE619', 23.03, 2.58),
  u('paleogene', 'Paléogène', '#FD9A52', 66, 23.03),
  u('cretace-sup', 'Crétacé sup.', '#A6D84A', 100.5, 66, 'cretace'),
  u('cretace-inf', 'Crétacé inf.', '#8CCD57', 145, 100.5, 'cretace'),
  u('cretace', 'Crétacé', '#7FC64E', 145, 66),
  u('jurassique-sup', 'Jurassique sup.', '#B3E3EE', 163.5, 145, 'jurassique'),
  u('jurassique-moy', 'Jurassique moy.', '#80CFD8', 174.7, 163.5, 'jurassique'),
  u('jurassique-inf', 'Jurassique inf.', '#42AED0', 201.4, 174.7, 'jurassique'),
  u('jurassique', 'Jurassique', '#34B2C9', 201.4, 145),
  u('trias', 'Trias', '#812B92', 251.9, 201.4),
  u('permien', 'Permien', '#F04028', 298.9, 251.9),
  u('carbonifere', 'Carbonifère', '#67A599', 358.9, 298.9),
  u('devonien', 'Dévonien', '#CB8C37', 419.2, 358.9),
  u('silurien', 'Silurien', '#B3E1B6', 443.8, 419.2),
  u('ordovicien', 'Ordovicien', '#009270', 485.4, 443.8),
  u('cambrien', 'Cambrien', '#7FA056', 538.8, 485.4),
  u('brioverien', 'Briovérien (Néoprotérozoïque)', '#FEB342', 1000, 538.8),
  u('icartien', 'Icartien (Paléoprotérozoïque)', '#F74370', 2500, 1000),
]

const TOLERANCE_MA = 0.01

// Finest unit containing the whole interval, null when it overflows every unit.
export function ageUnitFor(startMa: number, endMa: number): AgeUnit | null {
  let best: AgeUnit | null = null
  for (const unit of AGE_UNITS) {
    const contains = startMa <= unit.startMa + TOLERANCE_MA && endMa >= unit.endMa - TOLERANCE_MA
    if (contains && (!best || unit.startMa - unit.endMa < best.startMa - best.endMa)) best = unit
  }
  return best
}

export type AgeSource = 'descr' | 'notation' | 'none'

export interface FormationAge {
  unit: AgeUnit | null
  source: AgeSource
}

export function ageUnitOfBounds(bounds: {
  ageStartMa?: number
  ageEndMa?: number
}): AgeUnit | null {
  const { ageStartMa, ageEndMa } = bounds
  return ageStartMa === undefined || ageEndMa === undefined
    ? null
    : ageUnitFor(ageStartMa, ageEndMa)
}

// Age written in DESCR. A parenthesised age wins. A stage named outside
// parentheses refines the notation (contained in its interval) or fills the gap
// when the notation gives no precise age; on contradiction the notation wins.
export function descrAgeFor(notation: string, descr: string): DescrAge | null {
  const inParens = parseDescrAge(descr)
  if (inParens?.ageStartMa !== undefined) return inParens
  const scanned = scanDescrAge(descr)
  if (scanned?.ageStartMa === undefined || scanned.ageEndMa === undefined) {
    return inParens ?? scanned
  }
  const geo = classifyNotation(notation)
  const noPreciseAge = ageUnitOfBounds(geo) === null
  const contained =
    geo.ageStartMa !== undefined &&
    geo.ageEndMa !== undefined &&
    scanned.ageStartMa <= geo.ageStartMa + TOLERANCE_MA &&
    scanned.ageEndMa >= geo.ageEndMa - TOLERANCE_MA
  return noPreciseAge || contained ? scanned : inParens
}

export function formationAge(notation: string, descr: string = ''): FormationAge {
  const descrUnit = ageUnitOfBounds(descrAgeFor(notation, descr) ?? {})
  if (descrUnit) return { unit: descrUnit, source: 'descr' }
  const notationUnit = ageUnitOfBounds(classifyNotation(notation))
  return notationUnit ? { unit: notationUnit, source: 'notation' } : { unit: null, source: 'none' }
}
