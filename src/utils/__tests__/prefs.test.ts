// @vitest-environment happy-dom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { readPref, writePref } from '../prefs.ts'

describe('prefs', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('writes and reads a value', () => {
    writePref('geo-test', 'ouvert')
    expect(readPref('geo-test')).toBe('ouvert')
  })

  it('returns null for a missing key', () => {
    expect(readPref('geo-missing')).toBeNull()
  })

  it('returns null when reading throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(readPref('geo-test')).toBeNull()
  })

  it('does not throw when writing throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => writePref('geo-test', 'x')).not.toThrow()
  })
})
