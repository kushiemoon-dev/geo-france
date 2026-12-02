import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseArgs } from '../cli.mjs'

test('no flag means generate with default paths', () => {
  const a = parseArgs([])
  assert.equal(a.mode, 'generate')
  assert.equal(a.fractions, undefined)
})

test('generate options', () => {
  const a = parseArgs(['--fractions', 'f.csv', '--out-json', 'o.json', '--out-report', 'r.md'])
  assert.deepEqual([a.mode, a.fractions, a.outJson, a.outReport], ['generate', 'f.csv', 'o.json', 'r.md'])
})

test('compute-fractions takes optional regions and --keep-work', () => {
  const a = parseArgs(['--compute-fractions', 'corse', 'bretagne', '--keep-work'])
  assert.deepEqual([a.mode, a.regions, a.keepWork], ['compute', ['corse', 'bretagne'], true])
  assert.deepEqual(parseArgs(['--compute-fractions']).regions, [])
})

test('fetch-catalogue mode', () => {
  assert.equal(parseArgs(['--fetch-catalogue']).mode, 'fetch')
})

test('unknown flag or missing value throws', () => {
  assert.throws(() => parseArgs(['--nope']), /--nope/)
  assert.throws(() => parseArgs(['--fractions']), /--fractions/)
})

test('prototype keys are not options', () => {
  assert.throws(() => parseArgs(['constructor']), /constructor/)
  assert.throws(() => parseArgs(['toString']), /toString/)
})

test('two mode flags are rejected', () => {
  assert.throws(() => parseArgs(['--fetch-catalogue', '--compute-fractions']), /mode/)
  assert.throws(() => parseArgs(['--compute-fractions', 'corse', '--fetch-catalogue']), /mode/)
})

test('options incompatible with the mode are rejected', () => {
  assert.throws(() => parseArgs(['--compute-fractions', '--out-json', 'o.json']), /--out-json/)
  assert.throws(() => parseArgs(['--fetch-catalogue', '--out-report', 'r.md']), /--out-report/)
  assert.throws(() => parseArgs(['--keep-work']), /--keep-work/)
  assert.throws(() => parseArgs(['--fetch-catalogue', '--keep-work']), /--keep-work/)
  assert.throws(() => parseArgs(['corse']), /corse/)
})
