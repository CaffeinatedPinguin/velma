import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const SOURCE_ROOT = `${process.cwd()}/src`
const FEATURES_ROOT = `${SOURCE_ROOT}/features`
const FIXTURES_ROOT = `${SOURCE_ROOT}/test/fixtures/contractSources`

function collectSchemaFiles(directory: string): string[] {
  let entries
  try {
    entries = readdirSync(directory, { withFileTypes: true })
  } catch {
    return []
  }
  const files: string[] = []
  for (const entry of entries) {
    const path = `${directory}/${entry.name}`
    if (entry.isDirectory()) {
      files.push(...collectSchemaFiles(path))
    } else if (entry.name.endsWith('.schemas.ts')) {
      files.push(path)
    }
  }
  return files
}

function filesWithoutSatisfies(directory: string): string[] {
  return collectSchemaFiles(directory).filter(
    (path) => !readFileSync(path, 'utf8').includes('satisfies'),
  )
}

describe('the feature schema convention', () => {
  it('every feature schema is checked against the contract with satisfies', () => {
    // Stage 1 has no features yet, so the real set is empty and the check passes.
    expect(filesWithoutSatisfies(FEATURES_ROOT)).toEqual([])
  })

  it('detects a fixture schema that is not checked with satisfies', () => {
    // The fixture proves the convention check rejects a hand-made schema.
    expect(filesWithoutSatisfies(FIXTURES_ROOT)).toEqual([`${FIXTURES_ROOT}/invalid.schemas.ts`])
  })

  it('accepts the fixture schema that uses satisfies', () => {
    const checked = collectSchemaFiles(FIXTURES_ROOT).filter(
      (path) => !filesWithoutSatisfies(FIXTURES_ROOT).includes(path),
    )

    expect(checked).toEqual([`${FIXTURES_ROOT}/valid.schemas.ts`])
  })
})
