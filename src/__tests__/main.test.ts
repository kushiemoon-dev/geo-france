// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'

const loadInitialRegion = vi.fn()
const initRegions = vi.fn()
const addSheetsLayers = vi.fn()
const setupConsole = vi.fn()
const resizeMap = vi.fn()

vi.mock('maplibre-gl/dist/maplibre-gl.css', () => ({}))
vi.mock('../styles/index.css', () => ({}))
vi.mock('../ui/theme.ts', () => ({ initTheme: vi.fn() }))
vi.mock('../ui/console/shell.ts', () => ({
  setupConsole: (...a: unknown[]) => setupConsole(...a),
}))
vi.mock('../map/sheets-layer.ts', () => ({
  addSheetsLayers: (...a: unknown[]) => addSheetsLayers(...a),
}))
vi.mock('../telemetry.ts', () => ({ initSentry: vi.fn(), initPlausible: vi.fn() }))
vi.mock('../map/setup.ts', () => ({
  createMap: () => ({ on: (_e: string, cb: () => void) => cb(), resize: () => resizeMap() }),
}))
vi.mock('../utils/fossils-enriched.ts', () => ({ prefetchEnrichedFossils: vi.fn() }))
vi.mock('../map/region-manager.ts', () => ({
  initRegions: (...a: unknown[]) => initRegions(...a),
  loadInitialRegion: (...a: unknown[]) => loadInitialRegion(...a),
}))
vi.mock('../controls/info-panel.ts', () => ({ setupInfoPanel: vi.fn() }))
const restoreFormationFromHash = vi.fn()
vi.mock('../ui/console/formation-link.ts', () => ({
  restoreFormationFromHash: (...a: unknown[]) => restoreFormationFromHash(...a),
}))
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
    addSheetsLayers.mockClear()
    resizeMap.mockClear()
    setupConsole.mockClear()
    restoreFormationFromHash.mockClear()
  })

  it('mounts the console and resizes the map before framing the region, so the fit uses the final map height', async () => {
    await bootWith('')
    const mount = setupConsole.mock.invocationCallOrder[0]!
    const resize = resizeMap.mock.invocationCallOrder.at(-1)!
    const frame = loadInitialRegion.mock.invocationCallOrder[0]!
    expect(mount).toBeLessThan(frame)
    expect(resize).toBeGreaterThan(mount)
    expect(resize).toBeLessThan(frame)
  })

  it('adds the sheet grid before the region layers and mounts the console', async () => {
    await bootWith('')
    expect(setupConsole).toHaveBeenCalledTimes(1)
    expect(addSheetsLayers.mock.invocationCallOrder[0]!).toBeLessThan(
      initRegions.mock.invocationCallOrder[0]!
    )
  })

  it('loads an overseas territory requested in the URL', async () => {
    await bootWith('?region=martinique')
    expect(loadInitialRegion).toHaveBeenCalledWith(expect.anything(), 'martinique', { frame: true })
  })

  it('falls back to france for an unknown slug', async () => {
    await bootWith('?region=nowhere')
    expect(loadInitialRegion).toHaveBeenCalledWith(expect.anything(), 'france', { frame: true })
  })

  it('keeps the view of the URL hash instead of framing the region', async () => {
    await bootWith('#z=12/49.28/-0.7')
    expect(loadInitialRegion).toHaveBeenCalledWith(expect.anything(), 'france', { frame: false })
  })

  it('restores the formation of the URL once the region is loading', async () => {
    await bootWith('')
    expect(restoreFormationFromHash).toHaveBeenCalledTimes(1)
  })
})
