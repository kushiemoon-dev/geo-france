import data from './notices.generated.json'

export interface Notice {
  sheet: string
  name: string
  url: string
}

export interface Sheet extends Notice {
  brgmName: string
  regions: string[]
  bbox: [number, number, number, number]
}

export const SHEETS: readonly Sheet[] = data as Sheet[]

export function groupByRegion(sheets: readonly Sheet[]): Record<string, Notice[]> {
  const sorted = [...sheets].sort((a, b) => a.sheet.localeCompare(b.sheet))
  const grouped: Record<string, Notice[]> = {}
  for (const { sheet, name, url, regions } of sorted) {
    for (const region of regions) {
      grouped[region] = [...(grouped[region] ?? []), { sheet, name, url }]
    }
  }
  return grouped
}

export const NOTICES: Record<string, Notice[]> = groupByRegion(SHEETS)
