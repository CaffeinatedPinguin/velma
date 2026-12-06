import { describe, expect, it } from 'vitest'
import { DOUBLE_SLASH, SAFE_REDIRECT, sanitizeInternalRedirect } from './sanitizeInternalRedirect'

const SCRIPT_SCHEME = ['javascript', ':alert(1)'].join('')

describe('sanitizeInternalRedirect accepted paths', () => {
  it('keeps a relative path of this origin', () => {
    expect(sanitizeInternalRedirect('/notes')).toBe('/notes')
    expect(sanitizeInternalRedirect('/notes?x=1')).toBe('/notes?x=1')
    expect(sanitizeInternalRedirect('/notes#details')).toBe('/notes#details')
    expect(sanitizeInternalRedirect('/')).toBe('/')
  })

  it('accepts a missing value as the safe redirect', () => {
    expect(sanitizeInternalRedirect(undefined)).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect(null)).toBe(SAFE_REDIRECT)
  })
})

describe('sanitizeInternalRedirect relative path guards', () => {
  it('rejects an empty value or a path without the leading slash', () => {
    expect(sanitizeInternalRedirect('')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect('notes')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect(' /notes')).toBe(SAFE_REDIRECT)
  })

  it('rejects a double slash anywhere in the value', () => {
    expect(DOUBLE_SLASH).toBe('//')
    expect(sanitizeInternalRedirect('//evil.example')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect('/notes//evil')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect('/notes?next=//evil.example')).toBe(SAFE_REDIRECT)
  })

  it('rejects an encoded protocol-relative value', () => {
    // A value decoded once may still hold the encoded slashes of `//evil`.
    expect(sanitizeInternalRedirect('%2F%2Fevil')).toBe(SAFE_REDIRECT)
  })
})

describe('sanitizeInternalRedirect untrusted inputs', () => {
  it('rejects an absolute URL and a script scheme', () => {
    expect(sanitizeInternalRedirect('https://evil.example')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect(SCRIPT_SCHEME)).toBe(SAFE_REDIRECT)
  })

  it('rejects a backslash in any position', () => {
    expect(sanitizeInternalRedirect('/\\evil')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect('\\\\evil.example')).toBe(SAFE_REDIRECT)
  })

  it('rejects control characters', () => {
    expect(sanitizeInternalRedirect('/notes\n')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect('/notes\tnext')).toBe(SAFE_REDIRECT)
    expect(sanitizeInternalRedirect('/notes\u007fnext')).toBe(SAFE_REDIRECT)
  })
})
