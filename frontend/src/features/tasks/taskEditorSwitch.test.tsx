import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { startEditing } from '../../test/startEditing'
import type { ApiReply, ApiRequest } from '../../test/apiAdapter'
import { mockApi } from '../../test/apiAdapter'
import { TASK_TODAY, TASKS_PATH, TODAY, TOMORROW, tasksResponder } from '../../test/tasksApi'
import { EDIT_TASK, PUT_URL, sentPutBody } from '../../test/tasksEditorApi'
import {
  findTodayHeading,
  renderTaskRoute,
  renderTaskScreen,
  setUpTaskScreens,
} from '../../test/tasksScreen'

setUpTaskScreens()

const SECOND_TASK = {
  ...TASK_TODAY,
  id: '12121212-1212-4212-8212-121212121212',
  title: 'Odpowiedzieć na maila',
}
const TWO_TASKS = { tasks: [EDIT_TASK, SECOND_TASK], occurrences: [] }

function titleInput(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
}

function taskListGets(requests: readonly ApiRequest[]): number {
  return requests.filter((request) => request.method === 'GET' && request.url === TASKS_PATH).length
}

function lastPutBody(requests: readonly ApiRequest[]): Record<string, unknown> {
  const put = requests
    .filter((request) => request.method === 'PUT' && request.url === PUT_URL)
    .at(-1)

  if (put === undefined) {
    throw new Error('The editor sent no PUT')
  }

  return JSON.parse(put.data as string) as Record<string, unknown>
}

async function saveChangedTitle(title: string): Promise<void> {
  fireEvent.change(await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }), {
    target: { value: title },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
  await waitFor(() => {
    expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
  })
}

async function expectStoredDueForm(name: string, endDateExclusive: string | null): Promise<void> {
  const stored = {
    ...TASK_TODAY,
    title: `Zadanie ${name}`,
    startAt: null,
    startDate: TODAY,
    endDateExclusive,
    dueDay: TODAY,
    createdAt: '2026-12-01T08:00:00Z',
  }
  const responder = tasksResponder({ tasks: [stored], occurrences: [] })
  const requests = renderTaskScreen('/today', responder)

  await findTodayHeading()
  fireEvent.click(await screen.findByRole('button', { name: stored.title }))
  await startEditing()
  await saveChangedTitle('Po tytule')
  expect(sentPutBody(requests).endDateExclusive).toBe(endDateExclusive)

  fireEvent.click(await screen.findByRole('button', { name: 'Po tytule' }))
  await startEditing()
  fireEvent.click(await screen.findByRole('button', { name: 'Termin: Dziś' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Gotowe' }))
  await saveChangedTitle('Po gotowe')
  expect(lastPutBody(requests).endDateExclusive).toBe(endDateExclusive)
}

describe('the stored form of a one-day due date', () => {
  it('keeps a stored single day or one-day range through a title change and an untouched sheet', async () => {
    await expectStoredDueForm('single day', null)
    await expectStoredDueForm('one-day range', TOMORROW)
  })
})

describe('switching to another task with a changed draft', () => {
  it('asks before dropping a changed draft', async () => {
    renderTaskScreen('/today', tasksResponder(TWO_TASKS))
    await findTodayHeading()
    fireEvent.click(await screen.findByRole('button', { name: EDIT_TASK.title }))
    await startEditing()
    const draft = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })

    fireEvent.change(draft, { target: { value: 'Niedokończony szkic' } })

    fireEvent.click(screen.getByRole('button', { name: SECOND_TASK.title }))
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByText('Odrzucić zmiany?')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    expect(titleInput().value).toBe('Niedokończony szkic')

    fireEvent.click(screen.getByRole('button', { name: SECOND_TASK.title }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Odrzuć' }),
    )
    await startEditing()
    await waitFor(() => {
      expect(titleInput().value).toBe(SECOND_TASK.title)
    })
  })
})

interface PendingSave {
  readonly requests: ApiRequest[]
  readonly release: (reply: ApiReply) => void
}

function pendingSave(): PendingSave {
  let release: (reply: ApiReply) => void = () => undefined
  const pending = new Promise<ApiReply>((resolve) => {
    release = resolve
  })
  let held = false
  const base = tasksResponder(TWO_TASKS)
  const requests = mockApi((request) => {
    if (request.method === 'PUT' && !held) {
      held = true

      return pending
    }

    return base(request)
  })

  return { requests, release }
}

async function switchToSecondTask(): Promise<void> {
  renderTaskRoute('/today')
  await findTodayHeading()
  fireEvent.click(await screen.findByRole('button', { name: EDIT_TASK.title }))
  await startEditing()
  const title = await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })

  fireEvent.change(title, { target: { value: 'Zapis w locie' } })
  fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))
  fireEvent.click(screen.getByRole('button', { name: SECOND_TASK.title }))
  const dialog = await screen.findByRole('dialog')

  fireEvent.click(within(dialog).getByRole('button', { name: 'Odrzuć' }))
  await startEditing()
  await waitFor(() => {
    expect(titleInput().value).toBe(SECOND_TASK.title)
  })
}

describe('a save response for the task that was left', () => {
  it('does not close the editor of the task opened in the meantime', async () => {
    const { requests, release } = pendingSave()

    await switchToSecondTask()
    const getsBefore = taskListGets(requests)

    await act(async () => {
      release({ status: 200, data: { ...EDIT_TASK, title: 'Zapis w locie' } })
      await Promise.resolve()
    })
    await waitFor(() => {
      expect(taskListGets(requests)).toBeGreaterThan(getsBefore)
    })
    expect(titleInput().value).toBe(SECOND_TASK.title)
  })

  it('does not close the editor when the left task no longer exists', async () => {
    const { release } = pendingSave()

    await switchToSecondTask()

    await act(async () => {
      release({ status: 404, data: { code: 'task_not_found' } })
      await Promise.resolve()
    })
    expect(titleInput().value).toBe(SECOND_TASK.title)
  })
})
