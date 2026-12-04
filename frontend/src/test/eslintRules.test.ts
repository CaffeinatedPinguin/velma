// @vitest-environment node
import { ESLint } from 'eslint'
import { describe, expect, it, vi } from 'vitest'

// Loading the whole typescript-eslint project on first use exceeds the 5 s
// default on a loaded worker; only the ESLint-running test files need this.
vi.setConfig({ testTimeout: 15_000 })

const fixturePath = 'src/app/eslint-fixture.ts'
const eslint = new ESLint()

async function retryMessagesOf(
  source: string,
): Promise<{ ruleId: string | null; message: string }[]> {
  const results = await eslint.lintText(source, { filePath: fixturePath })
  const messages = results.flatMap((result) => result.messages)
  return messages.filter(
    (message) => message.ruleId === 'no-restricted-syntax' && message.message.includes('ADR 0004'),
  )
}

describe('the useMutation retry rule', () => {
  it('rejects retrying useMutation with a number other than zero', async () => {
    const source =
      "import { useMutation } from '@tanstack/react-query'\n\nconst mutation = useMutation({ mutationFn: async () => 'ok', retry: 3 })\n\nexport default mutation\n"

    expect(await retryMessagesOf(source)).not.toEqual([])
  })

  it('accepts retry disabled or zero on useMutation', async () => {
    const source =
      "import { useMutation } from '@tanstack/react-query'\n\nconst withoutRetry = useMutation({ mutationFn: async () => 'a', retry: false })\nconst zeroRetry = useMutation({ mutationFn: async () => 'b', retry: 0 })\n\nexport { withoutRetry, zeroRetry }\n"

    expect(await retryMessagesOf(source)).toEqual([])
  })
})

describe('the default mutation retry rule', () => {
  it('rejects a retry default above zero for mutations', async () => {
    const source =
      "import { QueryClient } from '@tanstack/react-query'\n\nconst client = new QueryClient({ defaultOptions: { mutations: { retry: 3 } } })\n\nexport default client\n"

    expect(await retryMessagesOf(source)).not.toEqual([])
  })

  it('accepts a zero retry default for mutations', async () => {
    const source =
      "import { QueryClient } from '@tanstack/react-query'\n\nconst client = new QueryClient({ defaultOptions: { mutations: { retry: 0 } } })\n\nexport default client\n"

    expect(await retryMessagesOf(source)).toEqual([])
  })
})
