import { describe, expect, it } from 'vitest'
import { appConfig } from './index'
import { parseAppConfig } from './schema'

const validEnv = { VITE_API_BASE_PATH: '/api' }

describe('app configuration', () => {
  it('loads the test default through Vite', () => {
    expect(appConfig).toEqual({ apiBaseUrl: '/api', apiOrigin: '' })
    expect(Object.isFrozen(appConfig)).toBe(true)
  })

  it('maps the environment to a frozen typed configuration', () => {
    const config = parseAppConfig(validEnv)

    expect(config).toEqual({ apiBaseUrl: '/api', apiOrigin: '' })
    expect(Object.isFrozen(config)).toBe(true)
  })

  it('rejects a missing address with a readable error', () => {
    expect(() => parseAppConfig({})).toThrow(/VITE_API_BASE_PATH/)
  })

  it('rejects an address that is not a server path', () => {
    const relativePath = { ...validEnv, VITE_API_BASE_PATH: 'api' }
    const foreignUrl = { ...validEnv, VITE_API_BASE_PATH: '//other.example' }

    expect(() => parseAppConfig(relativePath)).toThrow(/VITE_API_BASE_PATH/)
    expect(() => parseAppConfig(foreignUrl)).toThrow(/VITE_API_BASE_PATH/)
  })
})
