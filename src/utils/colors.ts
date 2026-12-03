// Build a MapLibre expression that colours formations by ICS age unit.
// A tile feature carrying AGE_UNIT uses it; older tiles fall back on the NOTATION
// prefix rules of geology-data.ts, whose age gives the unit colour.

import type { ExpressionSpecification } from 'maplibre-gl'
import { AGE_UNITS, ageUnitOfBounds } from './age-units.ts'
import { SORTED_RULES, classifyNotation, type GeologyEntry } from './geology-data.ts'

const NEUTRAL = '#CCCCCC'

function prefixCondition(prefix: string): ExpressionSpecification {
  const len = prefix.length
  return ['==', ['slice', ['get', 'NOTATION'], 0, len], prefix] as ExpressionSpecification
}

function entryColor(entry: GeologyEntry): string {
  return ageUnitOfBounds(entry)?.color ?? NEUTRAL
}

function buildNotationCase(): unknown[] {
  const parts: unknown[] = ['case']
  for (const { prefix, entry } of SORTED_RULES) {
    parts.push(prefixCondition(prefix), entryColor(entry))
  }
  // classifyNotation() strips a leading "(...)" (e.g. "(b2-r)LM" gives "b2-r"),
  // which this render-time slice of the raw NOTATION cannot reproduce: explicit case.
  parts.push(prefixCondition('(b'), entryColor(classifyNotation('b')))
  parts.push(NEUTRAL)
  return parts
}

export function buildColorExpression(): ExpressionSpecification {
  const byUnit: unknown[] = ['match', ['get', 'AGE_UNIT']]
  for (const unit of AGE_UNITS) byUnit.push(unit.key, unit.color)
  byUnit.push(NEUTRAL)
  return [
    'case',
    ['has', 'AGE_UNIT'],
    byUnit,
    buildNotationCase(),
  ] as unknown as ExpressionSpecification
}

export const LEGEND_PERIODS = AGE_UNITS.map(({ label, color }) => ({ label, color }))
