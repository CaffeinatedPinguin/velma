import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

const frontendDir = process.cwd()
const scriptPath = join(frontendDir, 'scripts', 'generate-api.mjs')
const contractPath = join(frontendDir, '..', 'api', 'openapi', 'public.json')

// Each test spawns several `node scripts/generate-api.mjs` processes. Under a
// loaded machine (parallel builds) that can exceed the 5000 ms Vitest default,
// so give every spawning test an explicit ceiling well below the 120 s gate.
const GENERATOR_TEST_TIMEOUT_MS = 60_000

const createdDirs = []

function temporaryDirectory() {
  const directory = mkdtempSync(join(tmpdir(), 'velma-api-'))
  createdDirs.push(directory)
  return directory
}

function runGenerator(argumentsList) {
  const result = spawnSync(process.execPath, [scriptPath, ...argumentsList], { encoding: 'utf8' })
  expect(result.error).toBeUndefined()
  return result
}

afterEach(() => {
  while (createdDirs.length > 0) {
    rmSync(createdDirs.pop(), { recursive: true, force: true })
  }
})

describe('API generator', () => {
  it(
    'the generator output is deterministic and check mode passes on fresh output',
    () => {
      const outDir = temporaryDirectory()

      const generated = runGenerator(['--contract', contractPath, '--out', outDir])

      expect(generated.status).toBe(0)
      expect(generated.stderr).toBe('')
      const contractBefore = readFileSync(join(outDir, 'contract.ts'), 'utf8')
      const schemaBefore = readFileSync(join(outDir, 'schema.ts'), 'utf8')

      const checked = runGenerator(['--contract', contractPath, '--out', outDir, '--check'])
      expect(checked.status).toBe(0)

      const regenerated = runGenerator(['--contract', contractPath, '--out', outDir])
      expect(regenerated.status).toBe(0)
      expect(readFileSync(join(outDir, 'contract.ts'), 'utf8')).toBe(contractBefore)
      expect(readFileSync(join(outDir, 'schema.ts'), 'utf8')).toBe(schemaBefore)
    },
    GENERATOR_TEST_TIMEOUT_MS,
  )

  it(
    'generates the error codes and component types from the contract',
    () => {
      const outDir = temporaryDirectory()
      expect(runGenerator(['--contract', contractPath, '--out', outDir]).status).toBe(0)

      const document = JSON.parse(readFileSync(contractPath, 'utf8'))
      const errorCodeValues = document.components.schemas.ApiException.properties.code.enum

      const enums = readFileSync(join(outDir, 'enums.ts'), 'utf8')
      const types = readFileSync(join(outDir, 'types.ts'), 'utf8')
      const limits = readFileSync(join(outDir, 'limits.ts'), 'utf8')

      expect(enums).toContain('export const ErrorCode = {')
      expect(enums).toContain('export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode]')
      for (const value of errorCodeValues) {
        expect(enums).toContain(`'${value}'`)
      }
      expect(types).toContain("export type PageResponse = components['schemas']['PageResponse']")
      expect(types).toContain("export type ApiException = components['schemas']['ApiException']")
      expect(limits.trimEnd()).toBe(
        '// This file is generated, do not edit.\n// Source: api/openapi/public.json',
      )
    },
    GENERATOR_TEST_TIMEOUT_MS,
  )

  it(
    'check mode fails when the generated files drift from the contract',
    () => {
      const outDir = temporaryDirectory()
      const contractDir = temporaryDirectory()
      expect(runGenerator(['--contract', contractPath, '--out', outDir]).status).toBe(0)

      const document = JSON.parse(readFileSync(contractPath, 'utf8'))
      document.components.schemas.ApiException.properties.code.enum.push('drifted_code')
      const driftedContract = join(contractDir, 'public.json')
      writeFileSync(driftedContract, JSON.stringify(document), 'utf8')

      const checked = runGenerator(['--contract', driftedContract, '--out', outDir, '--check'])

      expect(checked.status).toBe(1)
      expect(checked.stderr).toContain('pnpm run generate:api')
    },
    GENERATOR_TEST_TIMEOUT_MS,
  )
})
