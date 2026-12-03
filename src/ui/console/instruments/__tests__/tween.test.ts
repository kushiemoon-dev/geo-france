// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

let reduced = false
const fmt = (n: number): string => String(Math.round(n))

async function load() {
  vi.resetModules()
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: reduced }))
  )
  return (await import('../tween.ts')).tweenNumber
}

describe('tweenNumber', () => {
  let el: HTMLElement

  beforeEach(() => {
    vi.useFakeTimers()
    reduced = false
    el = document.createElement('span')
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('writes "n. d." and forgets the previous value for null', async () => {
    const tweenNumber = await load()
    tweenNumber(el, 12, fmt)
    tweenNumber(el, null, fmt)
    expect(el.textContent).toBe('n. d.')
    expect(el.dataset.v).toBeUndefined()
  })

  it('sets the value at once under reduced motion', async () => {
    reduced = true
    const tweenNumber = await load()
    tweenNumber(el, 40, fmt)
    expect(el.textContent).toBe('40')
  })

  it('sets the value at once when it does not change', async () => {
    const tweenNumber = await load()
    el.dataset.v = '7'
    tweenNumber(el, 7, fmt)
    expect(el.textContent).toBe('7')
  })

  it('counts up and ends on the target', async () => {
    const tweenNumber = await load()
    tweenNumber(el, 100, fmt)
    await vi.advanceTimersByTimeAsync(700)
    expect(el.textContent).toBe('100')
  })

  it('lets a newer target win over an older animation', async () => {
    const tweenNumber = await load()
    tweenNumber(el, 100, fmt)
    await vi.advanceTimersByTimeAsync(100)
    tweenNumber(el, 20, fmt)
    await vi.advanceTimersByTimeAsync(700)
    expect(el.textContent).toBe('20')
  })
})
