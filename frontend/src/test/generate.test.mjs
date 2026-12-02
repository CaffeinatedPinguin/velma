import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { generateAll, staleFiles } from '../../scripts/generate-api.mjs'

const frontendDir = process.cwd()
const contractPath = join(frontendDir, '..', 'api', 'openapi', 'public.json')
const document = JSON.parse(readFileSync(contractPath, 'utf8'))

describe('API generator', () => {
  it('generates the same files on every run', async () => {
    const first = await generateAll(document)
    const second = await generateAll(document)

    expect(second).toEqual(first)
  })

  it('check mode reports drift and accepts fresh output', async () => {
    const generated = await generateAll(document)
    const drifted = `${generated['contract.ts']}// drift\n`

    expect(staleFiles(generated, generated)).toEqual([])
    expect(staleFiles({ ...generated, 'contract.ts': drifted }, generated)).toEqual(['contract.ts'])
  })

  it('generates the error codes and component types from the contract', async () => {
    const generated = await generateAll(document)
    const errorCodeValues = document.components.schemas.ApiException.properties.code.enum

    expect(generated['enums.ts']).toContain('export const ErrorCode = {')
    expect(generated['enums.ts']).toContain(
      'export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]',
    )
    for (const value of errorCodeValues) {
      expect(generated['enums.ts']).toContain(`'${value}'`)
    }
    expect(generated['types.ts']).toContain(
      "export type ApiException = components['schemas']['ApiException']",
    )
  })

  it('generates request limits from the contract', async () => {
    const generated = await generateAll(document)
    const languageMin = document.components.schemas.LanguageRequest.properties.language.minLength
    const timeZoneMin = document.components.schemas.TimeZoneRequest.properties.zone.minLength

    // The profile request schemas carry a minimum length, so the limits file is
    // no longer empty. Deriving the values from the contract keeps the
    // generator and the committed output from drifting apart.
    expect(generated['limits.ts']).toContain(
      `export const LANGUAGE_REQUEST_LANGUAGE_MIN_LENGTH = ${languageMin}`,
    )
    expect(generated['limits.ts']).toContain(
      `export const TIME_ZONE_REQUEST_ZONE_MIN_LENGTH = ${timeZoneMin}`,
    )
  })
})
