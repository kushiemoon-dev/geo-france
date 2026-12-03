import { bus } from '../core/events.ts'

export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'geo-theme'

export function getTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored === 'light' ? 'light' : 'dark'
}

export function setTheme(theme: Theme): void {
  localStorage.setItem(STORAGE_KEY, theme)
  document.documentElement.setAttribute('data-theme', theme)
  bus.emit('theme:change', { theme })
}

export function toggleTheme(): Theme {
  const next = getTheme() === 'dark' ? 'light' : 'dark'
  setTheme(next)
  return next
}

export function initTheme(): void {
  document.documentElement.setAttribute('data-theme', getTheme())
}
