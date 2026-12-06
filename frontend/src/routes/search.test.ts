import { describe, expect, it } from 'vitest'
import { listsSearchSchema, loginSearchSchema } from './search'

interface SearchCase {
  readonly search: Record<string, unknown>
  readonly expected: Record<string, unknown>
}

// The router gives these shapes for the address values it parses
// (`?error` is an empty string, `?expired=1` a number, `?new=true` a boolean,
// repeated keys an array), so the schema keeps the old validator's answers.
const loginCases: readonly SearchCase[] = [
  { search: {}, expected: {} },
  { search: { error: '' }, expected: { error: true } },
  { search: { error: '1' }, expected: { error: true } },
  { search: { redirectTo: '/notes?x=1' }, expected: { redirectTo: '/notes?x=1' } },
  { search: { redirectTo: 'https://evil.example' }, expected: { redirectTo: '/' } },
  { search: { redirectTo: '%2F%2Fevil' }, expected: { redirectTo: '/' } },
  { search: { redirectTo: 1 }, expected: {} },
  { search: { expired: '1' }, expected: { expired: '1' } },
  { search: { expired: 1 }, expected: { expired: '1' } },
  { search: { expired: true }, expected: {} },
  { search: { expired: [1] }, expected: { expired: '1' } },
  { search: { expired: '2' }, expected: {} },
  { search: { utm: 'x' }, expected: {} },
]

const listCases: readonly SearchCase[] = [
  { search: {}, expected: {} },
  { search: { new: '1' }, expected: { new: '1' } },
  { search: { new: 1 }, expected: { new: '1' } },
  { search: { new: true }, expected: {} },
  { search: { new: [1] }, expected: { new: '1' } },
  { search: { new: '2' }, expected: {} },
  { search: { utm: 'x' }, expected: {} },
]

describe('login search schema', () => {
  for (const { search, expected } of loginCases) {
    it(`parses ${JSON.stringify(search)}`, () => {
      expect(loginSearchSchema.parse(search)).toEqual(expected)
    })
  }
})

describe('list search schema', () => {
  for (const { search, expected } of listCases) {
    it(`parses ${JSON.stringify(search)}`, () => {
      expect(listsSearchSchema.parse(search)).toEqual(expected)
    })
  }
})
