import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AttachmentItem } from '../shared/ui'
import { ErrorCode } from '../shared/api/generated/enums'
import type { TaskResponse } from '../shared/api/generated/types'
import { mockApi } from './apiAdapter'
import type { ApiReply, ApiRequest, ApiResponder } from './apiAdapter'
import { ATTACHMENT_1, ATTACHMENT_2, createOwnerAttachmentApi, FILES_PATH } from './attachmentsApi'
import type { AttachmentApi } from './attachmentsApi'
import { LIST_WORK, taskListsResponder } from './taskListsApi'
import { FROZEN_NOW, TASKS_PATH, TODAY_ID, tasksResponder } from './tasksApi'
import type { TaskDataset } from './tasksApi'
import { EDIT_DATASET, EDIT_TASK, findPut, openEditor } from './tasksEditorApi'
import { findTodayHeading, renderTaskScreen, setUpTaskScreens } from './tasksScreen'
import { renderApp } from './renderApp'
import { startEditing } from './startEditing'
import { PHONE_WIDTH, viewport } from './viewport'

setUpTaskScreens()

const ATTACHMENTS_URL = `${TASKS_PATH}/${TODAY_ID}/attachments`
const ARCHIVED_TASK: TaskResponse = { ...EDIT_TASK, archivedAt: FROZEN_NOW }
const SECOND_TASK: TaskResponse = {
  ...EDIT_TASK,
  id: '12121212-1212-4212-8212-121212121212',
  title: 'Odpowiedzieć na maila',
}

function attachmentApi(
  initial: Readonly<Record<string, AttachmentItem[]>> = { [TODAY_ID]: [ATTACHMENT_1] },
  dataset: TaskDataset = EDIT_DATASET,
) {
  return createOwnerAttachmentApi(tasksResponder(dataset), TASKS_PATH, initial)
}

function failure(status: number, code: ErrorCode): ApiReply {
  return { status, data: { status, code, detail: '', params: {}, errors: [] } }
}

function rejectingUploads(reply: ApiReply): ApiResponder {
  const api = attachmentApi()

  return (request) =>
    request.method === 'POST' && request.url === ATTACHMENTS_URL ? reply : api.respond(request)
}

function addInput(): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>('Dodaj załącznik')
}

function pickFile(file: File): void {
  Object.defineProperty(addInput(), 'files', { value: [file], configurable: true })
  fireEvent.change(addInput())
}

function titleInput(): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })
}

function sentOf(requests: readonly ApiRequest[], method: string): ApiRequest[] {
  return requests.filter((request) => request.method === method)
}

async function openPreview(title: string = EDIT_TASK.title): Promise<void> {
  await findTodayHeading()
  fireEvent.click(await screen.findByRole('button', { name: title }))
  await screen.findByRole('region', { name: 'Zadanie' })
}

describe('task attachments in the editor', () => {
  it('lists the attachments and downloads one through the file API', async () => {
    const requests = await openEditor(attachmentApi().respond)

    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    expect(
      requests.some((request) => request.method === 'GET' && request.url === ATTACHMENTS_URL),
    ).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Pobierz paragon-zakupy.pdf' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'GET' && request.url === `${FILES_PATH}/${ATTACHMENT_1.fileId}`,
        ),
      ).toBe(true)
    })
  })
})

describe('uploading a task attachment', () => {
  it('uploads the file as multipart form data to the task address', async () => {
    const requests = await openEditor(attachmentApi({}).respond)

    await screen.findByText('Brak załączników')

    pickFile(new File(['hello'], 'notatka.txt', { type: 'text/plain' }))

    expect(await screen.findByText('notatka.txt')).toBeTruthy()
    const post = sentOf(requests, 'POST').find((request) => request.url === ATTACHMENTS_URL)

    expect(post?.data).toBeInstanceOf(FormData)
    const uploaded = (post?.data as FormData).get('file')

    expect(uploaded instanceof File ? uploaded.name : null).toBe('notatka.txt')
  })
})

describe('removing a task attachment', () => {
  it('removes an attachment only after the dialog is confirmed', async () => {
    const requests = await openEditor(attachmentApi().respond)

    await screen.findByText('paragon-zakupy.pdf')

    fireEvent.click(screen.getByRole('button', { name: 'Usuń załącznik paragon-zakupy.pdf' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })

    expect(sentOf(requests, 'DELETE')).toHaveLength(0)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń załącznik' }))

    await waitFor(() => {
      expect(
        sentOf(requests, 'DELETE').some(
          (request) => request.url === `${ATTACHMENTS_URL}/${ATTACHMENT_1.fileId}`,
        ),
      ).toBe(true)
    })
    expect(await screen.findByText('Brak załączników')).toBeTruthy()
    expect(findPut(requests)).toBeUndefined()
  })
})

describe('the task draft while attachments change', () => {
  it('keeps a changed title draft and sends no task update when files are added or removed', async () => {
    const requests = await openEditor(attachmentApi().respond)

    await screen.findByText('paragon-zakupy.pdf')
    fireEvent.change(titleInput(), { target: { value: 'Zmieniony tytuł' } })

    pickFile(new File(['x'], 'nowy.txt', { type: 'text/plain' }))
    expect(await screen.findByText('nowy.txt')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Usuń załącznik paragon-zakupy.pdf' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń załącznik' }))
    await waitFor(() => {
      expect(screen.queryByText('paragon-zakupy.pdf')).toBeNull()
    })

    expect(titleInput().value).toBe('Zmieniony tytuł')
    expect(findPut(requests)).toBeUndefined()
    expect(screen.getByRole('button', { name: 'Zapisz' })).toBeTruthy()
  })

  it('does not mark an untouched draft as changed after an upload', async () => {
    const requests = await openEditor(attachmentApi({}).respond)

    await screen.findByText('Brak załączników')

    pickFile(new File(['x'], 'nowy.txt', { type: 'text/plain' }))
    await screen.findByText('nowy.txt')

    expect(titleInput().value).toBe(EDIT_TASK.title)
    expect(findPut(requests)).toBeUndefined()
  })
})

describe('task attachment failures and task switching', () => {
  it('shows the task message when the server answers TASK_ARCHIVED', async () => {
    await openEditor(rejectingUploads(failure(409, ErrorCode.TASK_ARCHIVED)))
    await screen.findByText('paragon-zakupy.pdf')

    pickFile(new File(['x'], 'nowy.txt', { type: 'text/plain' }))

    const alert = await screen.findByRole('alert')

    expect(alert.textContent).toBe('Nie można dodać załącznika do zarchiwizowanego elementu.')
  })

  it('shows the attachments of the other task after a switch', async () => {
    const dataset = { tasks: [EDIT_TASK, SECOND_TASK], occurrences: [] }
    const api = attachmentApi(
      { [TODAY_ID]: [ATTACHMENT_1], [SECOND_TASK.id]: [ATTACHMENT_2] },
      dataset,
    )

    renderTaskScreen('/today', api.respond)
    await openPreview()
    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: SECOND_TASK.title }))
    expect(await screen.findByText('umowa.png')).toBeTruthy()
    expect(screen.queryByText('paragon-zakupy.pdf')).toBeNull()
  })
})

describe('task attachments on the phone', () => {
  it('sits in the editor form body', async () => {
    viewport(PHONE_WIDTH)
    await openEditor(attachmentApi().respond)

    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    const section = screen.getByTestId('attachments')

    expect(section.closest('form')).not.toBeNull()
    expect(within(section).getByRole('button', { name: 'Dodaj załącznik' })).toBeTruthy()
  })
})

describe('task attachments in the preview', () => {
  it('lists and downloads but never adds or removes', async () => {
    renderTaskScreen('/today', attachmentApi().respond)
    await openPreview()

    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pobierz paragon-zakupy.pdf' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Dodaj załącznik' })).toBeNull()
    expect(screen.queryByLabelText('Dodaj załącznik')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Usuń załącznik paragon-zakupy.pdf' })).toBeNull()
  })
})

async function openArchivedEditor(api: AttachmentApi): Promise<ApiRequest[]> {
  const lists = taskListsResponder()
  const requests = mockApi((request) =>
    request.url.startsWith(TASKS_PATH) ? api.respond(request) : lists(request),
  )

  renderApp(`/lists/${LIST_WORK.id}`)
  fireEvent.click(await screen.findByRole('button', { name: /^Zarchiwizowane/ }))
  fireEvent.click(await screen.findByRole('button', { name: ARCHIVED_TASK.title }))
  await screen.findByRole('region', { name: 'Zadanie' })
  await startEditing()
  await screen.findByText('paragon-zakupy.pdf')

  return requests
}

describe('task attachments of an archived task', () => {
  it('blocks adding with a reason while downloading and removing still work', async () => {
    const dataset = { tasks: [ARCHIVED_TASK], occurrences: [] }
    const requests = await openArchivedEditor(
      attachmentApi({ [TODAY_ID]: [ATTACHMENT_1] }, dataset),
    )

    const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Dodaj załącznik' })

    expect(add.disabled).toBe(true)
    expect(add.title).toContain('Zadanie jest zarchiwizowane')
    expect(addInput().disabled).toBe(true)
    expect(screen.getByRole('button', { name: 'Pobierz paragon-zakupy.pdf' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Usuń załącznik paragon-zakupy.pdf' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń załącznik' }))
    expect(await screen.findByText('Brak załączników')).toBeTruthy()
    expect(sentOf(requests, 'POST').some((request) => request.url === ATTACHMENTS_URL)).toBe(false)
  })
})

describe('creating a task', () => {
  it('has no attachments section before the task exists', async () => {
    mockApi(tasksResponder())
    renderApp('/today')
    const header = await screen.findByRole('banner')

    fireEvent.click(within(header).getByRole('button', { name: 'Dodaj' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: /Zadanie/ }))
    await screen.findByRole('heading', { name: 'Nowe zadanie' })

    expect(screen.queryByTestId('attachments')).toBeNull()
    expect(screen.queryByLabelText('Dodaj załącznik')).toBeNull()
  })
})
