// @vitest-environment node
import { ESLint } from 'eslint'
import { describe, expect, it, vi } from 'vitest'

// Loading the whole typescript-eslint project on first use exceeds the 5 s
// default on a loaded worker; only the ESLint-running test files need this.
vi.setConfig({ testTimeout: 15_000 })

const fixturePath = 'src/test/xss-fixture.tsx'
const eslint = new ESLint()

async function lintRuleIds(source: string): Promise<string[]> {
  const results = await eslint.lintText(source, { filePath: fixturePath })

  return results.flatMap((result) =>
    result.messages.map((message) => message.ruleId ?? message.message),
  )
}

describe('the XSS element rules', () => {
  it('rejects dangerouslySetInnerHTML', async () => {
    const source =
      "const element = <div dangerouslySetInnerHTML={{ __html: '<b>x</b>' }} />\nexport default element\n"

    expect(await lintRuleIds(source)).toContain('no-restricted-syntax')
  })

  it('rejects assigning to innerHTML', async () => {
    const source =
      "const element = document.createElement('div')\nelement.innerHTML = '<b>x</b>'\nexport default element\n"

    expect(await lintRuleIds(source)).toContain('no-restricted-syntax')
  })

  it('rejects assigning to outerHTML', async () => {
    const source =
      "const element = document.createElement('div')\nelement.outerHTML = '<b>x</b>'\nexport default element\n"

    expect(await lintRuleIds(source)).toContain('no-restricted-syntax')
  })
})

describe('the XSS script rules', () => {
  it('rejects eval', async () => {
    const source = "const run = (): void => {\n  eval('1')\n}\nexport default run\n"

    expect(await lintRuleIds(source)).toContain('no-eval')
  })

  it('rejects new Function', async () => {
    const source = "const run = new Function('return 1')\nexport default run\n"

    expect(await lintRuleIds(source)).toContain('no-new-func')
  })

  it('rejects javascript: URLs', async () => {
    const source = 'const link = <a href="javascript:alert(1)">x</a>\nexport default link\n'

    expect(await lintRuleIds(source)).toContain('no-restricted-syntax')
  })

  it('accepts text content and https URLs', async () => {
    const source =
      "const element = document.createElement('a')\n\nelement.textContent = 'safe'\nelement.href = 'https://example.test'\nexport default element\n"

    expect(await lintRuleIds(source)).toEqual([])
  })
})
