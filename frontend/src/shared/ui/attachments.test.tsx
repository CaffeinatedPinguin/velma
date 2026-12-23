import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../app/i18n'
import { ApiException } from '../api'
import { ErrorCode } from '../api/generated/enums'
import { Language } from '../i18n/language'
import { Attachments } from './Attachments'
import type { AttachmentItem, AttachmentOperations } from './attachments'
import { ATTACHMENT_1, ATTACHMENT_2, UPLOADED_ATTACHMENT } from '../../test/noteAttachmentsApi'
import { renderWithProviders } from '../../test/providers'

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

function addInput(label = 'Dodaj załącznik'): HTMLInputElement {
  return screen.getByLabelText<HTMLInputElement>(label)
}

function pickFile(input: HTMLElement, file: File): void {
  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  fireEvent.change(input)
}

function actionButton(name: string): HTMLButtonElement {
  return screen.getByRole<HTMLButtonElement>('button', { name })
}

describe('the attachments list', () => {
  it('shows the truncated name, size, type icon and downloads the file', async () => {
    const download = vi.fn()
    const operations = makeOperations({
      list: () => Promise.resolve([ATTACHMENT_1, ATTACHMENT_2]),
      download,
    })
    const { container } = renderWithProviders(<Attachments operations={operations} />)

    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    expect(screen.getByText('paragon-zakupy.pdf').getAttribute('title')).toBe('paragon-zakupy.pdf')
    expect(screen.getByText('180 KB')).toBeTruthy()
    expect(screen.getByText('2 KB')).toBeTruthy()
    expect(container.querySelector('[data-kind="image"]')).not.toBeNull()

    fireEvent.click(actionButton('Pobierz paragon-zakupy.pdf'))
    expect(download).toHaveBeenCalledWith(ATTACHMENT_1)
  })
})

describe('the attachments loading error', () => {
  it('shows the error with retry and then the empty state', async () => {
    let attempts = 0
    const operations = makeOperations({
      list: () => {
        attempts += 1
        if (attempts === 1) {
          return Promise.reject(new ApiException({ status: 500, code: ErrorCode.INTERNAL_ERROR }))
        }

        return Promise.resolve([])
      },
    })

    renderWithProviders(<Attachments operations={operations} />)

    expect(await screen.findByText('Nie udało się wczytać załączników.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Spróbuj ponownie' }))
    expect(await screen.findByText('Brak załączników')).toBeTruthy()
  })
})

describe('uploading an attachment', () => {
  it('shows upload progress and appends the stored attachment', async () => {
    let report: (percent: number) => void = () => undefined
    let finish: (item: AttachmentItem) => void = () => undefined
    const operations = makeOperations({
      list: () => Promise.resolve([]),
      upload: (_file, onProgress) => {
        report = onProgress

        return new Promise((resolve) => {
          finish = resolve
        })
      },
    })

    renderWithProviders(<Attachments operations={operations} />)
    expect(await screen.findByText('Brak załączników')).toBeTruthy()

    pickFile(addInput(), new File(['x'], 'notatka.txt', { type: 'text/plain' }))
    expect(screen.getByTestId('attachment-progress').textContent).toContain('0%')
    act(() => {
      report(42)
    })
    expect(screen.getByTestId('attachment-progress').textContent).toContain('42%')

    await act(async () => {
      finish(UPLOADED_ATTACHMENT)
      await Promise.resolve()
    })
    expect(await screen.findByText('notatka.txt')).toBeTruthy()
    expect(screen.getByText('12 B')).toBeTruthy()
  })
})

const rejections = [
  {
    language: Language.PL,
    status: 413,
    code: ErrorCode.FILE_TOO_LARGE,
    message: 'Plik jest za duży.',
  },
  {
    language: Language.EN,
    status: 413,
    code: ErrorCode.FILE_TOO_LARGE,
    message: 'The file is too large.',
  },
  {
    language: Language.PL,
    status: 400,
    code: ErrorCode.FILE_TYPE_NOT_ALLOWED,
    message: 'Ten typ pliku nie jest dozwolony.',
  },
  {
    language: Language.EN,
    status: 400,
    code: ErrorCode.FILE_TYPE_NOT_ALLOWED,
    message: 'This file type is not allowed.',
  },
  {
    language: Language.PL,
    status: 400,
    code: ErrorCode.FILE_NAME_INVALID,
    message: 'Nazwa pliku jest nieprawidłowa.',
  },
  {
    language: Language.EN,
    status: 400,
    code: ErrorCode.FILE_NAME_INVALID,
    message: 'The file name is invalid.',
  },
  {
    language: Language.PL,
    status: 400,
    code: ErrorCode.BAD_REQUEST,
    message: 'Nie udało się dodać załącznika.',
  },
  {
    language: Language.PL,
    status: 500,
    code: ErrorCode.INTERNAL_ERROR,
    message: 'Nie udało się dodać załącznika.',
  },
] as const

describe('upload errors', () => {
  it.each(rejections)(
    'shows "$message" for $status in $language',
    async ({ language, status, code, message }) => {
      await i18n.changeLanguage(language)
      const operations = makeOperations({
        list: () => Promise.resolve([]),
        upload: () => Promise.reject(new ApiException({ status, code })),
      })

      renderWithProviders(<Attachments operations={operations} />)
      await screen.findByTestId('attachments')

      const label = language === Language.PL ? 'Dodaj załącznik' : 'Add attachment'

      pickFile(addInput(label), new File(['x'], 'plik.pdf', { type: 'application/pdf' }))
      expect((await screen.findByRole('alert')).textContent).toBe(message)
    },
  )
})

describe('removing an attachment', () => {
  it('asks for confirmation before detaching the file', async () => {
    const removed: string[] = []
    const operations = makeOperations({
      remove: (fileId) => {
        removed.push(fileId)

        return Promise.resolve()
      },
    })

    renderWithProviders(<Attachments operations={operations} />)
    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()

    fireEvent.click(actionButton('Usuń załącznik paragon-zakupy.pdf'))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })

    expect(removed).toEqual([])
    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Usunąć załącznik?' })).toBeNull()
    })
    expect(removed).toEqual([])

    fireEvent.click(actionButton('Usuń załącznik paragon-zakupy.pdf'))
    const confirm = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })

    fireEvent.click(within(confirm).getByRole('button', { name: 'Usuń załącznik' }))
    await waitFor(() => {
      expect(removed).toEqual([ATTACHMENT_1.fileId])
    })
    expect(await screen.findByText('Brak załączników')).toBeTruthy()
  })
})

describe('a blocked attachment list', () => {
  it('disables adding while keeping the existing list', async () => {
    renderWithProviders(
      <Attachments operations={makeOperations()} canAdd={false} addDisabledReason="Przywróć" />,
    )
    expect(await screen.findByText('paragon-zakupy.pdf')).toBeTruthy()
    const addButton = screen.getByRole<HTMLButtonElement>('button', { name: 'Dodaj załącznik' })

    expect(addButton.disabled).toBe(true)
    expect(addInput().disabled).toBe(true)
    expect(actionButton('Usuń załącznik paragon-zakupy.pdf')).toBeTruthy()
  })
})

describe('a script-looking attachment name', () => {
  it('renders the name literally without script elements', async () => {
    const dangerous: AttachmentItem = { ...ATTACHMENT_1, name: '<script>alert(1)</script>' }
    const operations = makeOperations({ list: () => Promise.resolve([dangerous]) })
    const { container } = renderWithProviders(<Attachments operations={operations} />)

    expect(await screen.findByText('<script>alert(1)</script>')).toBeTruthy()
    expect(container.querySelector('script')).toBeNull()
  })
})

describe('focus after removing an attachment', () => {
  it('moves focus to the next row, then to the add button', async () => {
    const operations = makeOperations({
      list: () => Promise.resolve([ATTACHMENT_1, ATTACHMENT_2]),
      remove: () => Promise.resolve(),
    })

    renderWithProviders(<Attachments operations={operations} />)
    expect(await screen.findByText('umowa.png')).toBeTruthy()

    fireEvent.click(actionButton('Usuń załącznik paragon-zakupy.pdf'))
    const first = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })

    fireEvent.click(within(first).getByRole('button', { name: 'Usuń załącznik' }))
    await waitFor(() => {
      expect(document.activeElement).toBe(actionButton('Pobierz umowa.png'))
    })

    fireEvent.click(actionButton('Usuń załącznik umowa.png'))
    const second = await screen.findByRole('dialog', { name: 'Usunąć załącznik?' })

    fireEvent.click(within(second).getByRole('button', { name: 'Usuń załącznik' }))
    await waitFor(() => {
      expect(document.activeElement).toBe(actionButton('Dodaj załącznik'))
    })
  })
})
