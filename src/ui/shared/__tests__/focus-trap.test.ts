// @vitest-environment happy-dom
import { describe, it, expect, beforeEach } from 'vitest'
import { trapFocus } from '../focus-trap.ts'

function press(el: HTMLElement, shiftKey = false): KeyboardEvent {
  const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true })
  el.dispatchEvent(e)
  return e
}

describe('trapFocus', () => {
  let panel: HTMLElement
  let first: HTMLButtonElement
  let last: HTMLButtonElement

  beforeEach(() => {
    document.body.innerHTML =
      '<div id="p"><button id="a"></button><a href="#x" id="b"></a><button id="c"></button></div>'
    panel = document.getElementById('p')!
    first = document.getElementById('a') as HTMLButtonElement
    last = document.getElementById('c') as HTMLButtonElement
  })

  it('wraps Tab from the last element to the first', () => {
    trapFocus(panel)
    last.focus()
    const e = press(last)
    expect(e.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(first)
  })

  it('wraps Shift+Tab from the first element to the last', () => {
    trapFocus(panel)
    first.focus()
    const e = press(first, true)
    expect(e.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(last)
  })

  it('leaves Tab alone in the middle of the panel', () => {
    trapFocus(panel)
    document.getElementById('b')!.focus()
    expect(press(document.getElementById('b')!).defaultPrevented).toBe(false)
  })

  it('stops trapping once released', () => {
    const release = trapFocus(panel)
    release()
    last.focus()
    expect(press(last).defaultPrevented).toBe(false)
  })
})
