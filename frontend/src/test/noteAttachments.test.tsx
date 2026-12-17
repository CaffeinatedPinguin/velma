import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { ErrorCode } from '../shared/api/generated/enums'
import type { NoteAttachmentResponse } from '../shared/api/generated/types'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiReply, ApiResponder } from './apiAdapter'
import { ATTACHMENT_1, createAttachmentApi, FILES_PATH } from './noteAttachmentsApi'
import { createNotesApi, NOTE_1_ID, NOTE_ARCHIVED_ID, NOTES_PATH } from './notesApi'
import { renderApp } from './renderApp'
import { DESKTOP_WIDTH, viewport } from './viewport'

const ATTACHMENTS_URL = `${NOTES_PATH}/${NOTE_1_ID}/attachments`

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

function addInput(): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>('Dodaj załącznik')
}

function actionButton(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>('button', { name })
}

function pickFile(input: HTMLElement, file: File): void {
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  fireEvent.change(input)
}

async function openDetail(title: string): Promise<void> {
  fireEvent.click(await screen.findByText(title))
  await screen.findByRole('heading', { level: 2, name: new RegExp(title) })
}

function attachmentResponder(
  initial: Readonly<Record<string, readonly NoteAttachmentResponse[]>> = {},
) {
  return createAttachmentApi(createNotesApi().respond, initial)
}

function failure(status: number, code: ErrorCode): ApiReply {
  return { status, data: { status, code, detail: '', params: {}, errors: [] } }
}

function rejectionResponder(reply: ApiReply): ApiResponder {
  const api = attachmentResponder()
  return (request) => {
    if (request.method === 'POST' && request.url === ATTACHMENTS_URL) {
      return reply
    }
    return api.respond(request)
  }
}

describe('listing and downloading note attachments', () => {
  it('lists and downloads attachments through the note API', async () => {
    const api = attachmentResponder({ [NOTE_1_ID]: [ATTACHMENT_1] })
    const requests = mockApi(api.respond)
    renderApp('/notes')
    await openDetail('Plan na kwartał')

    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    const listRequest = requests.find(
      (request) => request.method === 'GET' && request.url === ATTACHMENTS_URL,
    )
    expect(listRequest).toBeTruthy()
    fireEvent.click(actionButton('Pobierz paragon-zakupy.pdf'))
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

describe('uploading a note attachment', () => {
  it('uploads the file as multipart form data', async () => {
    const api = attachmentResponder()
    const requests = mockApi(api.respond)
    renderApp('/notes')
    await openDetail('Plan na kwartał')
    await screen.findByText('Brak załączników')

    pickFile(addInput(), new File(['hello'], 'notatka.txt', { type: 'text/plain' }))
    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'POST' && request.url === ATTACHMENTS_URL),
      ).toBe(true)
    })
    const post = requests.find(
      (request) => request.method === 'POST' && request.url === ATTACHMENTS_URL,
    )
    expect(post?.data).toBeInstanceOf(FormData)
    const uploaded = (post?.data as FormData).get('file')
    expect(uploaded instanceof File ? uploaded.name : null).toBe('notatka.txt')
    expect(await screen.findByText('notatka.txt')).toBeTruthy()
  })
})

describe('removing a note attachment', () => {
  it('detaches a file only after confirming the dialog', async () => {
    const api = attachmentResponder({ [NOTE_1_ID]: [ATTACHMENT_1] })
    const requests = mockApi(api.respond)
    renderApp('/notes')
    await openDetail('Plan na kwartał')
    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()

    fireEvent.click(actionButton('Usuń załącznik paragon-zakupy.pdf'))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })
    expect(requests.some((request) => request.method === 'DELETE')).toBe(false)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń załącznik' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'DELETE' &&
            request.url === `${ATTACHMENTS_URL}/${ATTACHMENT_1.fileId}`,
        ),
      ).toBe(true)
    })
    expect(await screen.findByText('Brak załączników')).toBeTruthy()
  })
})

describe('an oversized note attachment', () => {
  it('shows the too large message from the server response', async () => {
    mockApi(rejectionResponder(failure(413, ErrorCode.FILE_TOO_LARGE)))
    renderApp('/notes')
    await openDetail('Plan na kwartał')
    await screen.findByText('Brak załączników')

    pickFile(addInput(), new File(['x'], 'za-duzy.pdf', { type: 'application/pdf' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Plik jest za duży.')
    await waitFor(() => {
      expect(addInput().disabled).toBe(false)
    })
  })
})

describe('a disallowed note attachment type', () => {
  it('shows the type message from the server response', async () => {
    mockApi(rejectionResponder(failure(400, ErrorCode.FILE_TYPE_NOT_ALLOWED)))
    renderApp('/notes')
    await openDetail('Plan na kwartał')
    await screen.findByText('Brak załączników')

    pickFile(addInput(), new File(['x'], 'skrypt.html', { type: 'text/html' }))
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toBe('Ten typ pliku nie jest dozwolony.')
  })
})

describe('attachments of an archived note', () => {
  it('blocks adding while keeping the attachment list', async () => {
    const api = attachmentResponder({ [NOTE_ARCHIVED_ID]: [ATTACHMENT_1] })
    const requests = mockApi(api.respond)
    renderApp('/notes')
    fireEvent.click(await screen.findByRole('radio', { name: 'Archiwalne' }))
    fireEvent.click(await screen.findByText('Stary plan'))
    await screen.findByRole('heading', { level: 2, name: /Stary plan/ })

    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    const add = screen.getByRole<HTMLButtonElement>('button', { name: 'Dodaj załącznik' })
    expect(add.disabled).toBe(true)
    expect(addInput().disabled).toBe(true)
    expect(actionButton('Usuń załącznik paragon-zakupy.pdf')).toBeTruthy()
    fireEvent.click(add)
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
  })
})

describe('attachments in the note editor', () => {
  it('sits above the cancel and save footer', async () => {
    const api = attachmentResponder({ [NOTE_1_ID]: [ATTACHMENT_1] })
    mockApi(api.respond)
    renderApp('/notes')
    await openDetail('Plan na kwartał')
    fireEvent.click(screen.getByRole('button', { name: 'Edytuj' }))

    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    const attachments = screen.getByTestId('attachments')
    const save = screen.getByRole('button', { name: 'Zapisz zmiany' })
    const position = attachments.compareDocumentPosition(save)
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(attachments.parentElement?.nextElementSibling?.textContent).toContain('Anuluj')
  })
})

describe('closing the note editor during an upload', () => {
  it('aborts the upload request', async () => {
    const base = attachmentResponder()
    const requests = mockApi((request) => {
      if (request.method === 'POST' && request.url === ATTACHMENTS_URL) {
        return new Promise<ApiReply>(() => undefined)
      }
      return base.respond(request)
    })
    renderApp('/notes')
    await openDetail('Plan na kwartał')
    fireEvent.click(screen.getByRole('button', { name: 'Edytuj' }))
    await screen.findByRole('textbox', { name: 'Tytuł' })

    pickFile(addInput(), new File(['x'], 'notatka.txt', { type: 'text/plain' }))
    await waitFor(() => {
      expect(requests.some((request) => request.method === 'POST')).toBe(true)
    })
    const upload = requests.find((request) => request.method === 'POST')
    expect(upload?.signal?.aborted).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Anuluj' }))
    await waitFor(() => {
      expect(upload?.signal?.aborted).toBe(true)
    })
  })
})
