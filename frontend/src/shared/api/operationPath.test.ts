import { describe, expect, it, vi } from 'vitest'
import type { OperationId } from './generated/contract'

vi.mock('./generated/contract', () => ({
  contract: {
    getNote: { method: 'get', path: ['', 'api', 'v1', 'notes', '{id}'].join('/') },
  },
}))

import { operationPath } from './index'

const getNote = 'getNote' as unknown as OperationId
const encodedNote = ['', 'api', 'v1', 'notes', 'a%20b'].join('/')

describe('operation paths', () => {
  it('substitutes a path parameter with its encoded value', () => {
    expect(operationPath(getNote, { id: 'a b' })).toBe(encodedNote)
  })

  it('throws when a path parameter is missing and names it', () => {
    expect(() => operationPath(getNote, {})).toThrow(/id/)
  })
})
