import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import { ATTACHMENT_1, createOwnerAttachmentApi } from '../../../test/attachmentsApi'
import {
  occurrence,
  OCCURRENCE_ID,
  occurrenceServer,
  OCCURRENCES_PATH,
} from '../../../test/paymentOccurrencesApi'
import { renderApp } from '../../../test/renderApp'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

async function open(): Promise<ReturnType<typeof mockApi>> {
  const api = createOwnerAttachmentApi(
    occurrenceServer({ occurrence: occurrence() }).respond,
    OCCURRENCES_PATH,
    { [OCCURRENCE_ID]: [ATTACHMENT_1] },
  )
  const requests = mockApi(api.respond)

  renderApp(`/payments/occurrences/${OCCURRENCE_ID}`)
  await screen.findByRole('region', { name: 'Czynsz' })

  return requests
}

function pick(file: File): void {
  const input = screen.getByLabelText<HTMLInputElement>('Dodaj załącznik')

  Object.defineProperty(input, 'files', { value: [file], configurable: true })
  fireEvent.change(input)
}

describe('the attachments of a payment', () => {
  it('list the files of that payment and name the allowed types', async () => {
    await open()
    const files = await screen.findByTestId('attachments')

    expect(await within(files).findByText('paragon-zakupy.pdf')).toBeTruthy()
    expect(within(files).getByText('Dozwolone: PDF, JPEG, PNG, WEBP.')).toBeTruthy()
    expect(within(files).getByLabelText('Dodaj załącznik').getAttribute('accept')).toContain(
      'application/pdf',
    )
  })

  it('send a PDF to the payment', async () => {
    const requests = await open()

    await screen.findByTestId('attachments')
    pick(new File(['x'], 'faktura.pdf', { type: 'application/pdf' }))
    await waitFor(() => {
      expect(
        requests.some(
          (request) =>
            request.method === 'POST' &&
            request.url === `${OCCURRENCES_PATH}/${OCCURRENCE_ID}/attachments`,
        ),
      ).toBe(true)
    })
  })

  it('refuse another type with a clear message and send nothing', async () => {
    const requests = await open()

    await screen.findByTestId('attachments')
    pick(new File(['x'], 'notatka.txt', { type: 'text/plain' }))
    expect(
      await screen.findByText('Ten typ pliku nie jest dozwolony. Dodaj PDF, JPEG, PNG albo WEBP.'),
    ).toBeTruthy()
    expect(requests.some((request) => request.method === 'POST')).toBe(false)
  })
})
