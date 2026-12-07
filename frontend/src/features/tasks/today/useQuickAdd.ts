import type { SyntheticEvent } from 'react'
import { useState } from 'react'
import type { CreateTaskRequest } from '../../../shared/api/generated/types'
import { useCreateTask } from '../api/tasks.queries'

export interface QuickAddModel {
  readonly title: string
  readonly pending: boolean
  readonly failed: CreateTaskRequest | undefined
  readonly onChange: (title: string) => void
  readonly submit: (event: SyntheticEvent) => void
  readonly retry: (request: CreateTaskRequest) => void
}

/**
 * The quick add state: the title stays in the field until the server confirms,
 * so a failure never loses the text (spec 3). A success clears it and the
 * invalidation refreshes the groups.
 */
export function useQuickAdd(today: string): QuickAddModel {
  const create = useCreateTask()
  const [title, setTitle] = useState('')

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    const value = title.trim()
    if (value === '') {
      return
    }
    create.mutate(
      { title: value, startDate: today },
      {
        onSuccess: () => {
          setTitle('')
        },
      },
    )
  }

  return {
    title,
    pending: create.isPending,
    failed: create.isError ? create.variables : undefined,
    onChange: setTitle,
    submit,
    retry: (request) => {
      create.mutate(request, {
        onSuccess: () => {
          setTitle('')
        },
      })
    },
  }
}
