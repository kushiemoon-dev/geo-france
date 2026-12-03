// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { bus } from '../../core/events.ts'
import { getTheme, setTheme, toggleTheme, initTheme } from '../theme.ts'

describe('theme', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })

  it('defaults to dark without a stored preference, whatever the system says', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn() }))
    expect(getTheme()).toBe('dark')
    vi.unstubAllGlobals()
  })

  it('returns the stored preference', () => {
    localStorage.setItem('geo-theme', 'light')
    expect(getTheme()).toBe('light')
  })

  it('toggles and persists under geo-theme', () => {
    expect(toggleTheme()).toBe('light')
    expect(localStorage.getItem('geo-theme')).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(toggleTheme()).toBe('dark')
  })

  it('sets a given theme and emits theme:change', () => {
    const handler = vi.fn()
    bus.on('theme:change', handler)
    setTheme('light')
    expect(handler).toHaveBeenCalledWith({ theme: 'light' })
    bus.off('theme:change', handler)
  })

  it('initTheme applies the stored or default theme', () => {
    initTheme()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })
})
