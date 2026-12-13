import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const SOURCE_ROOT = `${process.cwd()}/src`
const TEST_DIRECTORY = `${SOURCE_ROOT}/test`
const ENTRY_HTML = `${process.cwd()}/index.html`

// Web Storage keeps only UI preferences (theme, list view). Mantine's color
// scheme manager persists the theme, so application modules do not touch Web
// Storage directly; a preferences module updates this rule with its exact keys
// (ADR 0008).
const STORAGE_REFERENCE = /\b(?:localStorage|sessionStorage)\b/

function isSourceFile(name: string): boolean {
  return name.endsWith('.ts') || name.endsWith('.tsx')
}

function collectSourceFiles(directory: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = `${directory}/${entry.name}`
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(path))
    } else if (isSourceFile(entry.name)) {
      files.push(path)
    }
  }
  return files
}

function isTestFile(path: string): boolean {
  const inTestDirectory = path.startsWith(`${TEST_DIRECTORY}/`)
  const hasTestSuffix = path.endsWith('.test.ts') || path.endsWith('.test.tsx')
  return inTestDirectory || hasTestSuffix
}

// The whole source is searched: a comment or a URL in a string cannot hide a
// reference that a real browser would still execute.
function referencesStorage(source: string): boolean {
  return STORAGE_REFERENCE.test(source)
}

describe('the Web Storage convention', () => {
  it('application code uses Web Storage only for UI preferences', () => {
    // given
    const sourceFiles = [...collectSourceFiles(SOURCE_ROOT), ENTRY_HTML].filter(
      (path) => !isTestFile(path),
    )

    // when
    const offenders = sourceFiles.filter((path) => referencesStorage(readFileSync(path, 'utf8')))

    // then
    expect(offenders).toEqual([])
  })

  it('finds a reference after a URL in the same line', () => {
    const source = "const base = 'http://localhost:8080'; window.sessionStorage.setItem('k', v)"

    expect(referencesStorage(source)).toBe(true)
  })

  it('finds a reference inside a comment', () => {
    expect(referencesStorage("// localStorage.setItem('theme', 'dark')")).toBe(true)
  })

  it('ignores a URL without a storage reference', () => {
    expect(referencesStorage("const base = 'http://localhost:8080'")).toBe(false)
  })
})
