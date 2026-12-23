import { act, cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../app/i18n'
import { Attachments } from '../shared/ui/Attachments'
import type { AttachmentItem, AttachmentOperations } from '../shared/ui/attachments'
import { Language } from '../shared/i18n/language'
import { ATTACHMENT_1, UPLOADED_ATTACHMENT } from './noteAttachmentsApi'
import { renderWithProviders } from './providers'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
})

function makeOperations(overrides: Partial<AttachmentOperations> = {}): AttachmentOperations {
  return {
    list: () => Promise.resolve([ATTACHMENT_1]),
    upload: () => Promise.resolve(UPLOADED_ATTACHMENT),
    remove: () => Promise.resolve(),
    download: () => undefined,
    ...overrides,
  }
}

function pickFile(input: HTMLElement, file: File): void {
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  fireEvent.change(input)
}

describe('an upload during the initial list load', () => {
  it('keeps the uploaded attachment when the older list response arrives', async () => {
    let resolveList: (items: readonly AttachmentItem[]) => void = () => undefined
    const operations = makeOperations({
      list: () =>
        new Promise((resolve) => {
          resolveList = resolve
        }),
      upload: () => Promise.resolve(UPLOADED_ATTACHMENT),
    })

    renderWithProviders(<Attachments operations={operations} />)

    pickFile(
      screen.getByLabelText<HTMLInputElement>('Dodaj załącznik'),
      new File(['x'], 'notatka.txt', { type: 'text/plain' }),
    )
    await act(async () => {
      resolveList([ATTACHMENT_1])
      await Promise.resolve()
    })
    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    expect(screen.getByText('notatka.txt')).toBeTruthy()
  })
})

describe('aborting an upload on unmount', () => {
  it('aborts the request and ignores its result after unmount', async () => {
    const received: { signal: AbortSignal | null } = { signal: null }
    let resolveUpload: (item: AttachmentItem) => void = () => undefined
    const operations = makeOperations({
      list: () => Promise.resolve([]),
      upload: (_file, _onProgress, requestSignal) => {
        received.signal = requestSignal

        return new Promise((resolve) => {
          resolveUpload = resolve
        })
      },
    })
    const { unmount } = renderWithProviders(<Attachments operations={operations} />)

    expect(await screen.findByText('Brak załączników')).toBeTruthy()

    pickFile(
      screen.getByLabelText<HTMLInputElement>('Dodaj załącznik'),
      new File(['x'], 'notatka.txt', { type: 'text/plain' }),
    )
    expect(received.signal?.aborted).toBe(false)
    unmount()
    expect(received.signal?.aborted).toBe(true)
    await act(async () => {
      resolveUpload(UPLOADED_ATTACHMENT)
      await Promise.resolve()
    })
  })
})
