import { describe, it, expect } from 'vitest'
import { buildLegendEntries, capEntries, cmykToHex, MAX_LEGEND_ROWS } from '../legend-entries.ts'

const feat = (props: Record<string, unknown>) => ({ properties: props })

describe('cmykToHex', () => {
  it('converts pure values', () => {
    expect(cmykToHex(100, 0, 100, 0)).toBe('#00ff00')
    expect(cmykToHex(0, 0, 0, 0)).toBe('#ffffff')
    expect(cmykToHex(0, 0, 0, 100)).toBe('#000000')
  })

  it('falls back to grey on missing or non numeric input', () => {
    expect(cmykToHex(undefined, 0, 0, 0)).toBe('#CCCCCC')
    expect(cmykToHex(0, 'x', 0, 0)).toBe('#CCCCCC')
    expect(cmykToHex(0, 0, null, 0)).toBe('#CCCCCC')
  })
})

describe('buildLegendEntries', () => {
  it('returns an empty list without features', () => {
    expect(buildLegendEntries([])).toEqual([])
  })

  it('skips features without NOTATION and DESCR', () => {
    expect(buildLegendEntries([feat({ C_FOND: 1 })])).toEqual([])
  })

  it('dedupes on notation and description, first color wins', () => {
    const entries = buildLegendEntries([
      feat({ NOTATION: 'c1c', DESCR: 'Craies', C_FOND: 100, M_FOND: 0, J_FOND: 100, N_FOND: 0 }),
      feat({ NOTATION: 'c1c', DESCR: 'Craies', C_FOND: 0, M_FOND: 0, J_FOND: 0, N_FOND: 0 }),
      feat({ NOTATION: 'c1c', DESCR: 'Autre' }),
    ])
    expect(entries).toHaveLength(2)
    expect(entries[0]?.color).toBe('#00ff00')
    expect(entries[0]?.label).toBe('Craies')
  })

  it('sorts dated formations recent first, undated last, then by notation', () => {
    const entries = buildLegendEntries([
      feat({ NOTATION: 'zzz', DESCR: 'a' }),
      feat({ NOTATION: 'j3', DESCR: 'a' }),
      feat({ NOTATION: 'n', DESCR: 'a' }),
      feat({ NOTATION: 'c1c', DESCR: 'a' }),
      feat({ NOTATION: 'p', DESCR: 'a' }),
      feat({ NOTATION: 'yyy', DESCR: 'a' }),
    ])
    expect(entries.map((e) => e.notation)).toEqual(['p', 'c1c', 'n', 'j3', 'yyy', 'zzz'])
    expect(entries[0]?.ageStartMa).toBe(5.333)
    expect(entries[4]?.ageStartMa).toBeNull()
  })

  it('sorts from the youngest to the oldest age unit: j7 (Tithonien) before j1 (Hettangien)', () => {
    const entries = buildLegendEntries([
      feat({ NOTATION: 'j1', DESCR: 'Calcaires' }),
      feat({ NOTATION: 'j7', DESCR: 'Calcaires' }),
      feat({ NOTATION: 'c2', DESCR: 'Craies' }),
    ])
    expect(entries.map((e) => e.notation)).toEqual(['c2', 'j7', 'j1'])
  })

  it('takes the age from DESCR before the notation', () => {
    const entries = buildLegendEntries([
      feat({ NOTATION: 'j1', DESCR: 'Schistes (Cambrien)' }),
      feat({ NOTATION: 'j7', DESCR: 'Calcaires' }),
    ])
    expect(entries.map((e) => e.notation)).toEqual(['j7', 'j1'])
    expect(entries[1]?.ageStartMa).toBe(538.8)
  })

  it('falls back on the notation age when no unit fits (Mz overflows every unit)', () => {
    const entries = buildLegendEntries([feat({ NOTATION: 'Mz', DESCR: 'Roches mésozoïques' })])
    expect(entries[0]?.ageStartMa).toBe(251.9)
  })

  it('leaves the hydrographic entities out: HYDRO, GLB and hydrographie', () => {
    const entries = buildLegendEntries([
      feat({ NOTATION: 'HYDRO', DESCR: "Réseau hydrographique, étendues d'eau" }),
      feat({ NOTATION: 'hydrographie', DESCR: 'Hydrographie' }),
      feat({ NOTATION: 'GLB', DESCR: 'Glacier' }),
      feat({ NOTATION: 'hydro', DESCR: 'Réseau hydrographique' }),
      feat({ NOTATION: 'j3', DESCR: 'Calcaires' }),
    ])
    expect(entries.map((e) => e.notation)).toEqual(['j3'])
  })

  it('keeps the marine part ° in the legend', () => {
    const entries = buildLegendEntries([
      feat({ NOTATION: '°', DESCR: 'Partie marine : fonds rocheux, îlots en mer' }),
    ])
    expect(entries).toHaveLength(1)
    expect(entries[0]?.ageStartMa).toBeNull()
  })

  it('displays Greek letters and tolerates a missing notation', () => {
    const entries = buildLegendEntries([
      feat({ NOTATION: 'ãK', DESCR: 'Granite' }),
      feat({ DESCR: 'Sans notation' }),
    ])
    expect(entries.map((e) => e.notation)).toContain('γK')
    expect(entries.map((e) => e.notation)).toContain('')
  })
})

describe('capEntries', () => {
  const make = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      key: String(i),
      notation: 'n',
      label: 'l',
      color: '#fff',
      ageStartMa: null,
    }))

  it('keeps everything at the threshold', () => {
    const r = capEntries(make(MAX_LEGEND_ROWS), MAX_LEGEND_ROWS)
    expect(r.shown).toHaveLength(MAX_LEGEND_ROWS)
    expect(r.hidden).toBe(0)
  })

  it('truncates above the threshold', () => {
    const r = capEntries(make(MAX_LEGEND_ROWS + 5), MAX_LEGEND_ROWS)
    expect(r.shown).toHaveLength(MAX_LEGEND_ROWS)
    expect(r.hidden).toBe(5)
  })
})
