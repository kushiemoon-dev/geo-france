import { describe, it, expect, vi, afterEach } from 'vitest'
import type { Sheet } from '../../config/notices.ts'
import {
  searchSheets,
  searchRegions,
  parsePlaces,
  searchPlaces,
  missingSheetNote,
  matchesSheet,
  matchesSheetGap,
  NO_MAP_TEXT,
} from '../place-search.ts'

const sheet = (n: string, name: string): Sheet =>
  ({ sheet: n, name, brgmName: name, url: '', regions: ['bretagne'], bbox: [0, 0, 1, 1] }) as Sheet

const SHEETS = [
  sheet('0277', 'Carhaix-Plouguer'),
  sheet('0100', 'Plouguerneau'),
  sheet('0420', 'Château-Salins'),
  sheet('0555', 'Saint-Carhaix'),
]

describe('searchSheets', () => {
  it('needs at least two characters', () => {
    expect(searchSheets(SHEETS, 'c', 5)).toEqual([])
    expect(searchSheets(SHEETS, ' ', 5)).toEqual([])
  })

  it('lists names starting with the query before names containing it', () => {
    expect(searchSheets(SHEETS, 'carh', 5).map((s) => s.sheet)).toEqual(['0277', '0555'])
  })

  it('ignores accents and case, and matches the sheet number', () => {
    expect(searchSheets(SHEETS, 'CHATEAU', 5).map((s) => s.sheet)).toEqual(['0420'])
    expect(searchSheets(SHEETS, '0277', 5).map((s) => s.sheet)).toEqual(['0277'])
  })

  it('caps the number of results', () => {
    expect(searchSheets(SHEETS, 'pl', 1)).toHaveLength(1)
  })
})

describe('searchRegions', () => {
  const regions = [
    { id: 'bretagne', name: 'Bretagne' },
    { id: 'ile-de-france', name: 'Île-de-France' },
    { id: 'reunion', name: 'La Réunion' },
    { id: 'pays-de-la-loire', name: 'Pays de la Loire' },
  ]

  it('needs two characters', () => {
    expect(searchRegions(regions, 'b')).toEqual([])
  })

  it('matches names ignoring accents, case and hyphens, names starting with the query first', () => {
    expect(searchRegions(regions, 'ILE DE').map((r) => r.id)).toEqual(['ile-de-france'])
    expect(searchRegions(regions, 'reunion').map((r) => r.id)).toEqual(['reunion'])
    expect(searchRegions(regions, 'de').map((r) => r.id)).toEqual([
      'ile-de-france',
      'pays-de-la-loire',
    ])
  })

  it('returns nothing for an unknown name', () => {
    expect(searchRegions(regions, 'zzz')).toEqual([])
  })
})

describe('parsePlaces', () => {
  it('keeps well formed results', () => {
    expect(
      parsePlaces({
        status: 'OK',
        results: [{ x: -3.5, y: 48.2, fulltext: 'Carhaix, 29', kind: 'commune' }],
      })
    ).toEqual([{ label: 'Carhaix, 29', kind: 'commune', lng: -3.5, lat: 48.2 }])
  })

  it('drops entries with missing or wrongly typed fields', () => {
    expect(
      parsePlaces({
        results: [
          { x: '1', y: 2, fulltext: 'a' },
          { x: 1, y: 2 },
          { x: 1, y: 2, fulltext: 42 },
          { x: 1, y: 2, fulltext: 'ok' },
        ],
      })
    ).toEqual([{ label: 'ok', kind: '', lng: 1, lat: 2 }])
  })

  it('returns an empty list for an unexpected shape', () => {
    expect(parsePlaces(null)).toEqual([])
    expect(parsePlaces('x')).toEqual([])
    expect(parsePlaces({ results: 3 })).toEqual([])
  })
})

describe('searchPlaces', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('calls the IGN completion endpoint with the encoded query', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ results: [{ x: 1, y: 2, fulltext: 'Lieu' }] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const signal = new AbortController().signal
    const places = await searchPlaces('saint brieuc', signal)
    expect(places).toHaveLength(1)
    const [url, init] = fetchMock.mock.calls[0]!
    expect(url).toContain('https://data.geopf.fr/geocodage/completion/')
    expect(url).toContain('text=saint%20brieuc')
    expect(url).toContain('maximumResponses=5')
    expect(init.signal).toBe(signal)
  })

  it('returns an empty list on a non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    expect(await searchPlaces('x', new AbortController().signal)).toEqual([])
  })
})

describe('missingSheetNote', () => {
  it('explains a sheet number that has no map', () => {
    expect(missingSheetNote(SHEETS, '0001')).toBe(
      'Feuille 0001 : pas de carte au 1/50 000 (en mer ou non publiée)'
    )
  })

  it('says nothing for a number that exists, is out of range, or is not a number', () => {
    expect(missingSheetNote(SHEETS, '0277')).toBeNull()
    expect(missingSheetNote(SHEETS, '9999')).toBeNull()
    expect(missingSheetNote(SHEETS, '0000')).toBeNull()
    expect(missingSheetNote(SHEETS, '012')).toBeNull()
    expect(missingSheetNote(SHEETS, 'caen')).toBeNull()
  })
})

describe('matchesSheet', () => {
  const caen = { sheet: '0171', name: 'Caen' } as never
  const yeu = { sheet: '0559', name: "Île d'Yeu" } as never

  it('matches the name, ignoring case and accents', () => {
    expect(matchesSheet(caen, 'CAEN')).toBe(true)
    expect(matchesSheet(yeu, 'ile')).toBe(true)
    expect(matchesSheet(caen, 'rouen')).toBe(false)
  })

  it('matches a number by its start only', () => {
    expect(matchesSheet(caen, '017')).toBe(true)
    expect(matchesSheet(caen, '71')).toBe(false)
  })

  it('matches everything on an empty query', () => {
    expect(matchesSheet(caen, '  ')).toBe(true)
  })
})

describe('matchesSheetGap', () => {
  const gap = ['0054', '0055', '0056']

  it('keeps a gap whose numbers start with the query, or on an empty query', () => {
    expect(matchesSheetGap(gap, '005')).toBe(true)
    expect(matchesSheetGap(gap, '0056')).toBe(true)
    expect(matchesSheetGap(gap, '')).toBe(true)
    expect(matchesSheetGap(gap, '  ')).toBe(true)
  })

  it('hides a gap on a name or another number', () => {
    expect(matchesSheetGap(gap, 'Caen')).toBe(false)
    expect(matchesSheetGap(gap, '0057')).toBe(false)
  })

  it('shares its text with the missing sheet note', () => {
    expect(NO_MAP_TEXT).toBe('pas de carte au 1/50 000 (en mer ou non publiée)')
  })
})
