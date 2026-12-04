// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { store } from '../../../core/state.ts'
import { bus } from '../../../core/events.ts'
import { initTabs, showTab } from '../tabs.ts'

function mount(): { sheets: HTMLButtonElement; settings: HTMLButtonElement; drawer: HTMLElement } {
  document.body.removeAttribute('data-tab')
  document.body.innerHTML = `
    <header><div role="tablist">
      <button role="tab" data-tab-target="feuilles" aria-selected="false" id="t-feuilles">Feuilles</button>
      <button role="tab" data-tab-target="reglages" aria-selected="false" id="t-reglages">Réglages</button>
    </div></header>
    <aside id="drawer">
      <section data-page="feuilles"><button id="in-feuilles">x</button></section>
      <section data-page="reglages"><button id="in-reglages">y</button></section>
      <article data-page="fiche" tabindex="-1"></article>
    </aside>`
  return {
    sheets: document.getElementById('t-feuilles') as HTMLButtonElement,
    settings: document.getElementById('t-reglages') as HTMLButtonElement,
    drawer: document.getElementById('drawer')!,
  }
}

describe('tabs', () => {
  let ui: ReturnType<typeof mount>

  beforeEach(() => {
    store.setState({ tab: 'vue' })
    ui = mount()
    initTabs(document.querySelector('[role=tablist]')!, ui.drawer)
  })

  it('shows a tab: store, body attribute and aria-selected follow', () => {
    showTab('reglages')
    expect(store.getState().tab).toBe('reglages')
    expect(document.body.dataset.tab).toBe('reglages')
    expect(ui.settings.getAttribute('aria-selected')).toBe('true')
    expect(ui.sheets.getAttribute('aria-selected')).toBe('false')
  })

  it('emits tab:change', () => {
    const handler = vi.fn()
    bus.on('tab:change', handler)
    showTab('feuilles')
    expect(handler).toHaveBeenCalledWith({ tab: 'feuilles' })
    bus.off('tab:change', handler)
  })

  it('opens from a click on a tab button and closes on a second click', () => {
    ui.sheets.click()
    expect(store.getState().tab).toBe('feuilles')
    ui.sheets.click()
    expect(store.getState().tab).toBe('vue')
    expect(document.body.dataset.tab).toBe('vue')
  })

  it('switches directly from one tab to another', () => {
    ui.sheets.click()
    ui.settings.click()
    expect(store.getState().tab).toBe('reglages')
  })

  it('closes with Escape when the drawer is open', () => {
    showTab('reglages')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(store.getState().tab).toBe('vue')
  })

  it('marks the Escape it used, so nothing else reacts to it', () => {
    showTab('reglages')
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    document.dispatchEvent(e)
    expect(e.defaultPrevented).toBe(true)
  })

  it('ignores Escape when the drawer is closed', () => {
    const handler = vi.fn()
    bus.on('tab:change', handler)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(handler).not.toHaveBeenCalled()
    bus.off('tab:change', handler)
  })

  it('does not close on an Escape already handled elsewhere', () => {
    showTab('reglages')
    const e = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    e.preventDefault()
    document.dispatchEvent(e)
    expect(store.getState().tab).toBe('reglages')
  })

  it('moves focus into the drawer on open and back to the opener on close', () => {
    ui.sheets.focus()
    ui.sheets.click()
    expect(ui.drawer.contains(document.activeElement)).toBe(true)
    showTab('vue')
    expect(document.activeElement).toBe(ui.sheets)
  })

  it('moves focus without scrolling: the closed drawer sits off screen and must not drag the page', () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus')
    ui.sheets.focus()
    focus.mockClear()
    showTab('feuilles')
    showTab('vue')
    expect(focus).toHaveBeenCalled()
    expect(focus.mock.calls.every((c) => (c[0] as FocusOptions)?.preventScroll === true)).toBe(true)
    focus.mockRestore()
  })

  it('skips disabled controls when moving focus into the drawer', () => {
    document.getElementById('in-reglages')!.setAttribute('disabled', '')
    ui.drawer
      .querySelector('[data-page="reglages"]')!
      .insertAdjacentHTML('beforeend', '<input id="second">')
    showTab('reglages')
    expect(document.activeElement?.id).toBe('second')
  })

  it('focuses the sheet article itself when the formation sheet opens', () => {
    showTab('fiche')
    expect(document.activeElement).toBe(ui.drawer.querySelector('[data-page="fiche"]'))
  })

  it('does nothing when asked for the tab already shown', () => {
    const handler = vi.fn()
    bus.on('tab:change', handler)
    showTab('vue')
    expect(handler).not.toHaveBeenCalled()
    bus.off('tab:change', handler)
  })
})
