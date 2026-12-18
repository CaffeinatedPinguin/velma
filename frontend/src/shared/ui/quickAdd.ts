import type { SyntheticEvent } from 'react'

/** The state behind a quick add field; `Request` is what a retry sends again. */
export interface QuickAddModel<Request> {
  readonly title: string
  readonly pending: boolean
  readonly failed: Request | undefined
  readonly onChange: (title: string) => void
  readonly submit: (event: SyntheticEvent) => void
  readonly retry: (request: Request) => void
}
