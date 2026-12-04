// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest'
import { createRose, drawRose } from '../rose-svg.ts'

describe('createRose', () => {
  it('builds a labelled dial with bezel, 72 ticks, grid, axes and 36 flat petals', () => {
    const svg = createRose('Rosace des sens de pendage')
    expect(svg.getAttribute('role')).toBe('img')
    expect(svg.getAttribute('aria-label')).toBe('Rosace des sens de pendage')
    expect(svg.getAttribute('viewBox')).toBe('-120 -120 240 240')
    expect(svg.querySelectorAll('.tic')).toHaveLength(72)
    expect(svg.querySelectorAll('.petale')).toHaveLength(36)
    expect(svg.querySelectorAll('.grille')).toHaveLength(2)
    expect(svg.querySelectorAll('.axe')).toHaveLength(2)
    expect([...svg.querySelectorAll('text')].map((t) => t.textContent)).toEqual([
      'N',
      'E',
      'S',
      'O',
    ])
    for (const petal of svg.querySelectorAll('.petale')) {
      expect(petal.getAttribute('d')).toContain('A0.0,0.0')
    }
  })
})

describe('drawRose', () => {
  it('scales petals to the largest value (radius 80)', () => {
    const svg = createRose('x')
    const values = new Array<number>(36).fill(0)
    values[3] = 10
    values[4] = 5
    drawRose(svg, values)
    const petals = svg.querySelectorAll('.petale')
    expect(petals[3]!.getAttribute('d')).toContain('A80.0,80.0')
    expect(petals[4]!.getAttribute('d')).toContain('A40.0,40.0')
    expect(petals[0]!.getAttribute('d')).toContain('A0.0,0.0')
  })

  it('flattens everything for empty data', () => {
    const svg = createRose('x')
    drawRose(svg, new Array<number>(36).fill(0))
    for (const petal of svg.querySelectorAll('.petale')) {
      expect(petal.getAttribute('d')).toContain('A0.0,0.0')
    }
  })
})

describe('rose compass letters', () => {
  it('hides N, E, S, O from screen readers', () => {
    const svg = createRose('Rosace')
    const letters = [...svg.querySelectorAll('text')]
    expect(letters).toHaveLength(4)
    expect(letters.every((t) => t.getAttribute('aria-hidden') === 'true')).toBe(true)
    expect(svg.getAttribute('role')).toBe('img')
  })
})
