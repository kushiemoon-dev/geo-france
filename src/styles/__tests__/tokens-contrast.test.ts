import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { contrastRatio } from '../../utils/contrast.ts'

const tokens = readFileSync(new URL('../tokens.css', import.meta.url), 'utf8')

function block(selector: string): Record<string, string> {
  const start = tokens.indexOf(`${selector} {`)
  const body = tokens.slice(start, tokens.indexOf('}', start))
  const vars: Record<string, string> = {}
  for (const m of body.matchAll(/(--geo-[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[m[1]!] = m[2]!
  return vars
}

const dark = block(':root')
const light = { ...dark, ...block("[data-theme='light']") }

describe.each([
  ['dark', dark],
  ['light', light],
])('%s theme tokens', (_name, theme) => {
  const backgrounds = ['--geo-bg-primary', '--geo-bg-panel', '--geo-bg-elevated']
  const texts = ['--geo-text-primary', '--geo-text-secondary', '--geo-text-muted', '--geo-link']

  it.each(texts)('%s reaches WCAG AA (4.5:1) on every background', (text) => {
    for (const bg of backgrounds) {
      expect(contrastRatio(theme[text]!, theme[bg]!), `${text} on ${bg}`).toBeGreaterThanOrEqual(
        4.5
      )
    }
  })

  it('draws faults readably on the panel (3:1 for graphics)', () => {
    expect(contrastRatio(theme['--geo-fault']!, theme['--geo-bg-panel']!)).toBeGreaterThanOrEqual(3)
  })
})
