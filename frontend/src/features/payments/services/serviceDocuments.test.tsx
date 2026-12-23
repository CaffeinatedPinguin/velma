import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { Language } from '../../../shared/i18n/language'
import { restoreApi } from '../../../test/apiAdapter'
import { ATTACHMENT_2, createOwnerAttachmentApi } from '../../../test/attachmentsApi'
import { service, SERVICES_PATH } from '../../../test/paymentServicesApi'
import { fakeToday, openServices } from '../../../test/paymentServicesScreen'
import { DESKTOP_WIDTH, viewport } from '../../../test/viewport'

const POWER = service()

beforeEach(async () => {
  fakeToday()
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  vi.useRealTimers()
})

describe('the documents of a service', () => {
  it('are in their own tab, apart from the files of its payments', async () => {
    const files = createOwnerAttachmentApi(() => ({ status: 204 }), SERVICES_PATH, {
      [POWER.id]: [ATTACHMENT_2],
    })
    await openServices(
      {
        services: [POWER],
        onRequest: (request) =>
          request.url.includes('/attachments') ? files.respond(request) : undefined,
      },
      `/payments/services/${POWER.id}`,
      'Prąd',
    )
    const region = await screen.findByRole('region', { name: 'Prąd' })
    fireEvent.click(within(region).getByRole('tab', { name: 'Dokumenty' }))
    expect(await screen.findByText('umowa.png')).toBeTruthy()
    expect(screen.getByText('Dozwolone: PDF, JPEG, PNG, WEBP.')).toBeTruthy()
  })
})
