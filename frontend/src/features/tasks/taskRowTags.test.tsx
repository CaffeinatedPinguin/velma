import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import type { ApiResponder } from '../../test/apiAdapter'
import { LIST_WORK, taskListsResponder } from '../../test/taskListsApi'
import { TAG_HOME, TAG_WORK, TAGS_PATH } from '../../test/tagsApi'
import { TASK_TODAY, TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import type { TaskDataset } from '../../test/tasksApi'
import { renderApp } from '../../test/renderApp'
import { setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

const TAGGED = {
  ...TASK_TODAY,
  id: 'tagged',
  title: 'Z tagiem',
  listId: LIST_WORK.id,
  position: 1,
  tagIds: [TAG_WORK.id, TAG_HOME.id],
}

const UNTAGGED = {
  ...TASK_TODAY,
  id: 'untagged',
  title: 'Bez tagu',
  listId: LIST_WORK.id,
  position: 2,
  tagIds: [],
}

function handlesTasks(url: string): boolean {
  return url.startsWith(TASKS_PATH) || url === TAGS_PATH
}

function listResponder(dataset: TaskDataset): ApiResponder {
  const tasks = tasksResponder(dataset)
  const lists = taskListsResponder()
  return (request) => (handlesTasks(request.url) ? tasks(request) : lists(request))
}

async function rowOf(title: string): Promise<HTMLElement> {
  const row = (await screen.findByText(title)).closest('li')
  if (row === null) {
    throw new Error(`The row of "${title}" is not a list item`)
  }
  return row
}

describe('the tag of a list row', () => {
  it('shows the first tag name and never more than the mockup', async () => {
    mockApi(listResponder({ tasks: [TAGGED], occurrences: [] }))
    renderApp(`/lists/${LIST_WORK.id}`)
    const open = await screen.findByRole('region', { name: 'Otwarte' })

    const row = await rowOf('Z tagiem')
    expect(within(row).getByText('Praca')).toBeTruthy()
    expect(within(row).getByText('Praca').getAttribute('title')).toBe('Praca')
    expect(within(row).queryByText('Dom')).toBeNull()
    expect(within(open).getAllByText('Praca')).toHaveLength(1)
  })

  it('shows nothing for a task without tags', async () => {
    mockApi(listResponder({ tasks: [UNTAGGED], occurrences: [] }))
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    const row = await rowOf('Bez tagu')
    expect(within(row).queryByText('Praca')).toBeNull()
    expect(within(row).queryByText('Dom')).toBeNull()
  })

  it('shows the tag in the Inbox too', async () => {
    const inboxTask = { ...TAGGED, id: 'inbox-tagged', listId: null, position: 1 }
    mockApi(listResponder({ tasks: [inboxTask], occurrences: [] }))
    renderApp('/lists/inbox')
    await screen.findByRole('heading', { level: 1, name: 'Skrzynka' })

    const row = await rowOf('Z tagiem')
    expect(await within(row).findByText('Praca')).toBeTruthy()
  })
})

describe('the metadata line of a list row', () => {
  it('keeps the tag and the deadline as separate items', async () => {
    mockApi(listResponder({ tasks: [TAGGED], occurrences: [] }))
    renderApp(`/lists/${LIST_WORK.id}`)
    await screen.findByRole('region', { name: 'Otwarte' })

    const row = await rowOf('Z tagiem')
    const tag = within(row).getByText('Praca')
    const due = within(row).getByText('18:00')
    const mark = within(row).getByRole('img', { name: 'Priorytet niski' })
    expect(tag.parentElement).toBe(mark.parentElement)
    expect(due.parentElement).toBe(mark.parentElement)
  })
})
