import { bus } from '../../core/events.ts'
import { store } from '../../core/state.ts'
import type { Tab } from '../../core/types.ts'

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

let drawer: HTMLElement | null = null
let opener: HTMLElement | null = null
let escapeBound = false

function syncTabButtons(tab: Tab): void {
  document.querySelectorAll<HTMLElement>('[data-tab-target]').forEach((button) => {
    button.setAttribute('aria-selected', String(button.dataset.tabTarget === tab))
  })
}

function focusDrawer(tab: Tab): void {
  const page = drawer?.querySelector<HTMLElement>(`[data-page="${tab}"]`)
  if (!page) return
  const target = tab === 'fiche' ? page : (page.querySelector<HTMLElement>(FOCUSABLE) ?? page)
  if (!target.hasAttribute('tabindex') && target === page) target.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

/** Shows one tab: "vue" closes the drawer, the others open it on their page. */
export function showTab(tab: Tab): void {
  const previous = store.getState().tab
  if (tab === previous) return
  if (previous === 'vue') {
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  }
  store.setState({ tab })
  document.body.dataset.tab = tab
  syncTabButtons(tab)
  bus.emit('tab:change', { tab })

  if (tab === 'vue') {
    opener?.focus({ preventScroll: true })
    opener = null
  } else {
    focusDrawer(tab)
  }
}

/** Wires the tab buttons (clicking the open tab closes it) and Escape to close the drawer. */
export function initTabs(tablist: HTMLElement, drawerEl: HTMLElement): void {
  drawer = drawerEl
  tablist.querySelectorAll<HTMLElement>('[data-tab-target]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = button.dataset.tabTarget as Tab
      showTab(store.getState().tab === target ? 'vue' : target)
    })
  })
  document.body.dataset.tab = store.getState().tab
  syncTabButtons(store.getState().tab)

  if (escapeBound) return
  escapeBound = true
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented || store.getState().tab === 'vue') return
    showTab('vue')
    e.preventDefault()
  })
}
