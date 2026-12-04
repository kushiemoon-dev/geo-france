import { describe, it, expect } from 'vitest'
import { readHashView, readFormationParams, withFormationParams } from '../url-hash.ts'

describe('readHashView', () => {
  it('reads zoom, latitude and longitude', () => {
    expect(readHashView('#z=12/49.28/-0.70')).toEqual({ zoom: 12, lat: 49.28, lng: -0.7 })
  })

  it('reads the view among other parameters', () => {
    expect(readHashView('#z=8/45/3&f=OE&p=45/3')).toEqual({ zoom: 8, lat: 45, lng: 3 })
  })

  it.each([
    '',
    '#',
    '#z=abc',
    '#z=99/0/0',
    '#z=3/0/0',
    '#z=5/120/0',
    '#z=5/0/200',
    '#z=5/0',
    '#a=1',
  ])('ignores %j', (hash) => {
    expect(readHashView(hash)).toBeNull()
  })
})

describe('withFormationParams', () => {
  it('adds f and p and keeps the view', () => {
    expect(withFormationParams('#z=12/49.28/-0.7', { f: 'OE L', lat: 49.28, lng: -0.7 })).toBe(
      '#z=12/49.28/-0.7&f=OE%20L&p=49.28/-0.7'
    )
  })

  it('rounds the coordinates to 5 decimals', () => {
    expect(withFormationParams('#z=5/1/2', { f: 'a', lat: 49.123456789, lng: -0.987654321 })).toBe(
      '#z=5/1/2&f=a&p=49.12346/-0.98765'
    )
  })

  it('replaces the previous formation', () => {
    const first = withFormationParams('#z=5/1/2', { f: 'a', lat: 1, lng: 2 })
    expect(withFormationParams(first, { f: 'b', lat: 3, lng: 4 })).toBe('#z=5/1/2&f=b&p=3/4')
  })

  it('removes f and p with null and keeps the rest', () => {
    const first = withFormationParams('#z=5/1/2', { f: 'a', lat: 1, lng: 2 })
    expect(withFormationParams(first, null)).toBe('#z=5/1/2')
    expect(withFormationParams('', null)).toBe('')
  })

  it('works without a view in the hash', () => {
    expect(withFormationParams('', { f: 'a', lat: 1, lng: 2 })).toBe('#f=a&p=1/2')
  })
})

describe('readFormationParams', () => {
  it('reads back what withFormationParams wrote', () => {
    const hash = withFormationParams('#z=12/49.28/-0.7', { f: 'OE L', lat: 49.28, lng: -0.7 })
    expect(readFormationParams(hash)).toEqual({ f: 'OE L', lat: 49.28, lng: -0.7 })
  })

  it('does not turn + into a space', () => {
    expect(readFormationParams('#f=a+b&p=1/2')).toEqual({ f: 'a+b', lat: 1, lng: 2 })
  })

  it.each(['', '#z=5/1/2', '#f=a', '#p=1/2', '#f=a&p=x/y', '#f=a&p=1', '#f=%E0%A4%A&p=1/2'])(
    'returns null for %j',
    (hash) => {
      expect(readFormationParams(hash)).toBeNull()
    }
  )
})
