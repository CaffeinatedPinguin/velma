import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { startEditing } from '../../test/startEditing'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import { mockApi } from '../../test/apiAdapter'
import { TASKS_PATH, TOMORROW, tasksResponder } from '../../test/tasksApi'
import { EDIT_DATASET, EDIT_TASK, PUT_URL } from '../../test/tasksEditorApi'
import { findTodayHeading, renderTaskRoute, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const DUE_POINTER_FAILURE = {
  status: 400,
  data: {
    status: 400,
    code: 'task_schedule_invalid',
    detail: 'The task schedule is invalid.',
    params: {},
    errors: [{ pointer: '/startAt', code: 'task_schedule_invalid', params: {} }],
  },
} satisfies ApiReply

function lastPutBody(requests: readonly ApiRequest[]): Record<string, unknown> {
  const put = requests
    .filter((request) => request.method === 'PUT' && request.url === PUT_URL)
    .at(-1)

  if (put === undefined) {
    throw new Error('The editor sent no PUT')
  }

  return JSON.parse(put.data as string) as Record<string, unknown>
}

async function openEditorAndSaveTitle(title: string): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: EDIT_TASK.title }))
  await startEditing()
  fireEvent.change(await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }), {
    target: { value: title },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
}

interface HeldRefetch {
  readonly requests: ApiRequest[]
  readonly release: () => void
}

function heldListRefetch(): HeldRefetch {
  let held = false
  const releases: (() => void)[] = []
  const base = tasksResponder(EDIT_DATASET)
  const requests = mockApi((request) => {
    if (request.method === 'PUT') {
      held = true

      return base(request)
    }

    if (held && request.method === 'GET' && request.url === TASKS_PATH) {
      return new Promise<ApiReply>((resolve) => {
        releases.push(() => {
          resolve(base(request))
        })
      })
    }

    return base(request)
  })

  return {
    requests,
    release: () => {
      while (releases.length > 0) {
        releases.pop()?.()
      }
    },
  }
}

interface DuePointerState {
  readonly requests: ApiRequest[]
  readonly attempts: () => number
}

function duePointerFailure(): DuePointerState {
  const base = tasksResponder(EDIT_DATASET)
  let attempts = 0
  const requests = mockApi((request) => {
    if (request.method === 'PUT') {
      attempts += 1
      if (attempts === 1) {
        return DUE_POINTER_FAILURE
      }
    }

    return base(request)
  })

  return { requests, attempts: () => attempts }
}

describe('reopening a task right after its save', () => {
  it('shows the saved task before the list refetch answers', async () => {
    const held = heldListRefetch()

    renderTaskRoute('/today')
    await findTodayHeading()
    await openEditorAndSaveTitle('Nowy tytuł')
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })

    fireEvent.click(await screen.findByRole('button', { name: 'Nowy tytuł' }))
    await startEditing()
    const reopened = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })

    expect(reopened.value).toBe('Nowy tytuł')
    act(() => {
      held.release()
    })
  })
})

describe('fixing a due field after the server rejects it', () => {
  it('clears the form error and unlocks Save', async () => {
    const state = duePointerFailure()

    renderTaskRoute('/today')
    await findTodayHeading()
    await openEditorAndSaveTitle('Inny tytuł')
    const dueButton = await screen.findByRole('button', { name: 'Termin: Dziś 18:00' })
    const save = screen.getByRole<HTMLButtonElement>('button', { name: 'Zapisz' })

    expect(save.disabled).toBe(true)

    fireEvent.click(dueButton)
    fireEvent.click(await screen.findByRole('button', { name: 'Jutro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gotowe' }))
    await waitFor(() => {
      expect(save.disabled).toBe(false)
    })
    fireEvent.click(save)
    await waitFor(() => {
      expect(state.attempts()).toBe(2)
    })
    expect(lastPutBody(state.requests)).toMatchObject({
      title: 'Inny tytuł',
      startAt: `${TOMORROW}T18:00`,
    })
  })
})
