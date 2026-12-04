import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { isRasterRegion, rasterNoticeText } from '../../config/regions.ts'
import { LAYER_GROUPS, isGroupVisible, setLayerGroupVisible } from '../../map/layer-groups.ts'
import { setMapMode } from '../../map/map-mode.ts'
import { setSheetsVisible } from '../../map/sheets-layer.ts'
import type { IsolationDim, MapMode } from '../../core/types.ts'
import { isolate } from '../../map/highlight.ts'
import { readPref, writePref } from '../../utils/prefs.ts'
import { setPupitreOpen } from './pupitre.ts'
import { getTheme, setTheme, type Theme } from '../theme.ts'
import { h } from './dom.ts'
import type { ConsoleParts } from './shell.ts'

const SHEETS_GROUP = 'sheets'
const PRINTED_HELP = 'Les feuilles imprimées du BRGM s’affichent en zoomant sur un secteur.'

function choice(name: string, value: string, label: string): HTMLLabelElement {
  return h(
    'label',
    { class: 'segment' },
    h('input', { type: 'radio', name, value }),
    h('span', {}, label)
  )
}

function checkbox(value: string, label: string): HTMLLabelElement {
  return h('label', { class: 'couche' }, h('input', { type: 'checkbox', value }), label)
}

const inputs = (root: ParentNode, selector: string): HTMLInputElement[] => [
  ...root.querySelectorAll<HTMLInputElement>(selector),
]

/** Background map, layers and theme, in the drawer. */
export function setupSettingsPage(
  map: maplibregl.Map,
  { pages }: Pick<ConsoleParts, 'pages'>
): void {
  const page = pages.settings
  const help = h('p', { class: 'aide' })
  const segments = h(
    'div',
    { class: 'segments' },
    choice('fond', 'national', 'Carte interactive'),
    choice('fond', 'local', 'Feuilles imprimées')
  )
  const layers = h(
    'fieldset',
    { id: 'couches' },
    h('legend', {}, 'Couches'),
    ...LAYER_GROUPS.map((g) => checkbox(g.id, g.label)),
    checkbox(SHEETS_GROUP, 'Découpage des feuilles')
  )
  const appearance = h(
    'div',
    { class: 'segments' },
    choice('theme', 'dark', 'Sombre'),
    choice('theme', 'light', 'Clair')
  )
  const pupitreBox = checkbox('pupitre', 'Afficher le panneau d’analyse')
  const isolation = h(
    'div',
    {
      class: 'segments',
      role: 'radiogroup',
      'aria-label': 'Autres formations pendant l’isolation',
    },
    choice('isolation', 'estompe', 'Estompées (15 %)'),
    choice('isolation', 'invisible', 'Invisibles')
  )
  page.replaceChildren(
    h('fieldset', {}, h('legend', {}, 'Fond géologique'), segments, help),
    layers,
    h(
      'fieldset',
      {},
      h('legend', {}, 'Panneau d’analyse'),
      pupitreBox,
      h('p', { class: 'aide' }, 'Autres formations pendant l’isolation'),
      isolation
    ),
    h('fieldset', {}, h('legend', {}, 'Apparence'), appearance)
  )

  const sync = (): void => {
    const { mode, regionId, layers: stored } = store.getState()
    const raster = isRasterRegion(regionId)
    for (const radio of inputs(segments, 'input')) {
      radio.checked = radio.value === mode
      radio.disabled = raster
    }
    help.textContent = raster ? rasterNoticeText(regionId) : PRINTED_HELP
    for (const box of inputs(layers, 'input')) {
      const group = LAYER_GROUPS.find((g) => g.id === box.value)
      box.checked = group ? isGroupVisible(group, stored) : (stored[SHEETS_GROUP] ?? true)
      box.disabled = raster || (mode === 'local' && box.value !== SHEETS_GROUP)
    }
    for (const radio of inputs(appearance, 'input')) radio.checked = radio.value === getTheme()
    inputs(pupitreBox, 'input')[0]!.checked = store.getState().pupitreOpen
    for (const radio of inputs(isolation, 'input')) {
      radio.checked = radio.value === store.getState().isolationDim
    }
  }

  segments.addEventListener('change', (e) => {
    setMapMode(map, (e.target as HTMLInputElement).value as MapMode)
  })
  layers.addEventListener('change', (e) => {
    const box = e.target as HTMLInputElement
    if (box.value === SHEETS_GROUP) {
      setSheetsVisible(map, box.checked)
      store.setState({ layers: { ...store.getState().layers, [SHEETS_GROUP]: box.checked } })
      return
    }
    const group = LAYER_GROUPS.find((g) => g.id === box.value)
    if (group) setLayerGroupVisible(map, group, box.checked)
  })
  appearance.addEventListener('change', (e) => {
    setTheme((e.target as HTMLInputElement).value as Theme)
  })

  pupitreBox.addEventListener('change', (e) =>
    setPupitreOpen((e.target as HTMLInputElement).checked)
  )
  isolation.addEventListener('change', (e) => {
    const isolationDim = (e.target as HTMLInputElement).value as IsolationDim
    store.setState({ isolationDim })
    writePref('geo-isolation', isolationDim)
    isolate(map, store.getState().isolated)
  })

  store.setState({
    isolationDim: readPref('geo-isolation') === 'invisible' ? 'invisible' : 'estompe',
  })
  bus.on('pupitre:change', sync)
  bus.on('mode:change', sync)
  bus.on('region:loaded', sync)
  bus.on('theme:change', sync)
  sync()
}
