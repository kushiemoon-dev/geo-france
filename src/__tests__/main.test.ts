// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'

const loadInitialRegion = vi.fn()
const initRegions = vi.fn()

vi.mock('maplibre-gl/dist/maplibre-gl.css', () => ({}))
vi.mock('../styles/index.css', () => ({}))
vi.mock('../ui/theme.ts', () => ({ initTheme: vi.fn() }))
vi.mock('../telemetry.ts', () => ({ initSentry: vi.fn(), initPlausible: vi.fn() }))
vi.mock('../map/setup.ts', () => ({
  createMap: () => ({ on: (_e: string, cb: () => void) => cb(), resize: vi.fn() }),
}))
vi.mock('../utils/fossils-enriched.ts', () => ({ prefetchEnrichedFossils: vi.fn() }))
vi.mock('../map/region-manager.ts', () => ({
  initRegions: (...a: unknown[]) => initRegions(...a),
  loadInitialRegion: (...a: unknown[]) => loadInitialRegion(...a),
}))
vi.mock('../controls/info-panel.ts', () => ({ setupInfoPanel: vi.fn() }))
vi.mock('../controls/layer-toggle.ts', () => ({ setupLayerToggle: vi.fn() }))
vi.mock('../controls/legend.ts', () => ({ setupLegend: vi.fn() }))
vi.mock('../controls/notices-panel.ts', () => ({ setupNoticesPanel: vi.fn() }))
vi.mock('../ui/controls/topbar.ts', () => ({ setupTopbar: vi.fn() }))
vi.mock('../map/dip-icon.ts', () => ({ registerDipIcon: vi.fn() }))

async function bootWith(search: string) {
  vi.resetModules()
  window.history.replaceState({}, '', `/${search}`)
  await import('../main.ts')
}

describe('main ?region= parameter', () => {
  beforeEach(() => {
    loadInitialRegion.mockClear()
    initRegions.mockClear()
  })

  it('loads an overseas territory requested in the URL', async () => {
    await bootWith('?region=martinique')
    expect(loadInitialRegion).toHaveBeenCalledWith(expect.anything(), 'martinique')
  })

  it('falls back to france for an unknown slug', async () => {
    await bootWith('?region=nowhere')
    expect(loadInitialRegion).toHaveBeenCalledWith(expect.anything(), 'france')
  })
})
