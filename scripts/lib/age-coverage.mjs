// Tally of how each distinct (NOTATION, DESCR) couple of a region gets its age:
// from its DESCR, from its notation, or not at all (neutral grey on the map).
import { formationAge } from '../../src/utils/age-units.ts'

export function tallyCouples(features) {
  const couples = new Map()
  for (const { NOTATION = '', DESCR = '' } of features) {
    const key = `${NOTATION}\u0000${DESCR}`
    const known = couples.get(key)
    if (known) known.polygons += 1
    else couples.set(key, { notation: NOTATION, descr: DESCR, polygons: 1 })
  }
  const bySource = { descr: [], notation: [], none: [] }
  for (const couple of couples.values()) {
    bySource[formationAge(couple.notation ?? '', couple.descr ?? '').source].push(couple)
  }
  return bySource
}

const count = (list) => list.reduce((sum, c) => sum + c.polygons, 0)

export function renderReport(regions) {
  const rows = regions.map(
    ({ slug, bySource: s }) =>
      `| ${slug} | ${s.descr.length} | ${s.notation.length} | ${s.none.length} | ${count(s.notation)} | ${count(s.none)} |`
  )
  const lists = regions.flatMap(({ slug, bySource: s }) => [
    `## ${slug}`,
    '',
    `### Age from the notation (${s.notation.length})`,
    ...s.notation.map((c) => `- \`${c.notation}\` : ${c.descr.replace(/\s+/g, ' ')}`),
    '',
    `### No age, neutral grey (${s.none.length})`,
    ...s.none.map((c) => `- \`${c.notation}\` : ${c.descr.replace(/\s+/g, ' ')}`),
    '',
  ])
  return [
    '# Formation age coverage',
    '',
    'Distinct NOTATION and DESCR couples per region, by where the age comes from.',
    'A polygon without a usable age in DESCR falls back on its notation, then on grey.',
    '',
    '| Region | From DESCR | From notation | None | Polygons on notation | Polygons on none |',
    '| --- | ---: | ---: | ---: | ---: | ---: |',
    ...rows,
    '',
    ...lists,
  ].join('\n')
}
