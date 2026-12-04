import type * as maplibregl from 'maplibre-gl'
import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import { readPref, writePref } from '../../utils/prefs.ts'
import { setIsolation } from './instruments/isolation.ts'
import type { ConsoleParts } from './shell.ts'

const PREF_KEY = 'geo-pupitre'
const TYPING = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])'

interface Wiring {
  map: maplibregl.Map
  pupitre: HTMLElement
  toggle: HTMLButtonElement
}

let wiring: Wiring | null = null
let stopKeys: AbortController | null = null

function apply(open: boolean): void {
  store.setState({ pupitreOpen: open })
  if (!wiring) return
  const { map, pupitre, toggle } = wiring
  document.body.dataset.pupitre = open ? 'ouvert' : 'ferme'
  const hadFocus = pupitre.contains(document.activeElement)
  pupitre.hidden = !open
  toggle.setAttribute('aria-pressed', String(open))
  if (!open && hadFocus) toggle.focus({ preventScroll: true })
  map.resize()
  bus.emit('pupitre:change', { open })
}

export function setPupitreOpen(open: boolean): void {
  writePref(PREF_KEY, open ? 'ouvert' : 'ferme')
  apply(open)
}

export const togglePupitre = (): void => setPupitreOpen(!store.getState().pupitreOpen)

function onKey(e: KeyboardEvent): void {
  if (e.defaultPrevented) return
  if (e.key === 'Escape') {
    // One Escape, one effect: the drawer (tabs.ts) went first, then the kept isolation, then the panel.
    if (store.getState().isolated !== null) setIsolation(wiring!.map, null)
    else if (store.getState().pupitreOpen) setPupitreOpen(false)
    else return
    e.preventDefault()
    return
  }
  if (e.key.toLowerCase() !== 's' || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.target instanceof Element && e.target.closest(TYPING)) return
  togglePupitre()
  e.preventDefault()
}

/**
 * The instrument panel is optional and closed by default. Call it after
 * initTabs: its Escape listener must run after the one of the drawer.
 */
export function setupPupitre(
  map: maplibregl.Map,
  { pupitre, pupitreToggle }: Pick<ConsoleParts, 'pupitre' | 'pupitreToggle'>
): void {
  wiring = { map, pupitre, toggle: pupitreToggle }
  pupitreToggle.addEventListener('click', togglePupitre)
  pupitre.querySelector('.pupitre-fermer')?.addEventListener('click', () => setPupitreOpen(false))
  stopKeys?.abort()
  stopKeys = new AbortController()
  document.addEventListener('keydown', onKey, { signal: stopKeys.signal })
  apply(readPref(PREF_KEY) === 'ouvert')
}
