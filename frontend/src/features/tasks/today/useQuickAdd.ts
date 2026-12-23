import type { SyntheticEvent } from 'react'
import { useState } from 'react'
import type { CreateTaskRequest } from '../../../shared/api/generated/types'
import type { QuickAddModel } from '../../../shared/ui'
import { useCreateTask } from '../api/tasks.queries'

/**
 * The quick add state. Only the title comes from the field; the caller decides
 * the rest of the task (today's date, an owning list or nothing for the Inbox).
 * Submit and retry share one sender, and a success clears the field only when
 * it still holds the sent title, so a title typed while the request was in
 * flight survives (spec 3).
 */
export function useQuickAdd(
  extra: Omit<CreateTaskRequest, 'title'>,
): QuickAddModel<CreateTaskRequest> {
  const create = useCreateTask()
  const [title, setTitle] = useState('')

  const send = (request: CreateTaskRequest): void => {
    create.mutate(request, {
      onSuccess: () => {
        setTitle((current) => (current.trim() === request.title ? '' : current))
      },
    })
  }

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    if (create.isPending) {
      return
    }

    const value = title.trim()

    if (value === '') {
      return
    }

    send({ ...extra, title: value })
  }

  return {
    title,
    pending: create.isPending,
    failed: create.isError ? create.variables : undefined,
    onChange: setTitle,
    submit,
    retry: (request) => {
      if (!create.isPending) {
        send(request)
      }
    },
  }
}
