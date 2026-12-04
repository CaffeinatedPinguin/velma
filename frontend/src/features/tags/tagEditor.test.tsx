import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import type { TagResponse } from '../../shared/api/generated/types'
import { Language } from '../../shared/i18n/language'
import { apiKey, restoreApi } from '../../test/apiAdapter'
import type { ApiReply } from '../../test/apiAdapter'
import { TAG_HOME, TAGS_PATH, hasRequest, tagPath } from '../../test/tagsApi'
import { openNewTag, openRename, renderTags, sentBody } from '../../test/tagsScreen'
import { DESKTOP_WIDTH, PHONE_WIDTH, viewport } from '../../test/viewport'

const CREATED: TagResponse = { id: 'tag-created', name: 'Podróże', color: 'GREEN', usageCount: 0 }

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

describe('saving a tag', () => {
  it('creates with the normalised name and the chosen colour, then refreshes', async () => {
    const requests = await renderTags({
      [apiKey('POST', TAGS_PATH)]: { status: 201, data: CREATED },
    })
    const dialog = await openNewTag()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: '  #Podróże  ' } })
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Zielony' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'POST', TAGS_PATH)).toBe(true)
    })
    expect(sentBody(requests, 'POST')).toEqual({ name: 'Podróże', color: 'GREEN' })
    await waitFor(() => {
      expect(requests.filter((request) => request.url === TAGS_PATH).length).toBeGreaterThan(1)
    })
  })

  it('updates with the stored colour', async () => {
    const requests = await renderTags()
    const dialog = await openRename()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Mieszkanie' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapisz' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'PUT', tagPath(TAG_HOME.id))).toBe(true)
    })
    expect(sentBody(requests, 'PUT')).toEqual({ name: 'Mieszkanie', color: 'BLUE' })
  })
})

describe('the save action', () => {
  it('stays disabled for a clean or invalid draft and enables after a valid change', async () => {
    await renderTags()
    const dialog = await openNewTag()
    const input = within(dialog).getByRole('textbox')

    expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' }).disabled).toBe(
      true,
    )

    fireEvent.change(input, { target: { value: ' dom ' } })
    expect(await within(dialog).findByText('Tag o tej nazwie już istnieje.')).toBeTruthy()
    expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' }).disabled).toBe(
      true,
    )

    fireEvent.change(input, { target: { value: 'Podróże' } })
    await waitFor(() => {
      expect(
        within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' }).disabled,
      ).toBe(false)
    })
  })
})

describe('a save in flight', () => {
  it('sends one request while a save is in flight', async () => {
    let release: (reply: ApiReply) => void = () => undefined
    const pending = new Promise<ApiReply>((resolve) => {
      release = resolve
    })
    const requests = await renderTags({ [apiKey('POST', TAGS_PATH)]: pending })
    const dialog = await openNewTag()
    const input = within(dialog).getByRole('textbox')
    fireEvent.change(input, { target: { value: 'Podróże' } })

    const form = dialog.querySelector('form')
    if (form === null) {
      throw new Error('Missing tag editor form')
    }
    fireEvent.submit(form)
    fireEvent.submit(form)

    await waitFor(() => {
      expect(requests.filter((request) => request.method === 'POST')).toHaveLength(1)
    })
    release({ status: 201, data: CREATED })
  })
})

describe('a draft across viewports', () => {
  it('keeps the draft when the desktop dialog becomes the phone sheet', async () => {
    await renderTags()
    const dialog = await openNewTag()
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Szkic' } })

    act(() => {
      viewport(PHONE_WIDTH)
    })

    const sheet = await screen.findByRole('dialog', { name: 'Nowy tag' })
    expect(within(sheet).getByRole<HTMLInputElement>('textbox').value).toBe('Szkic')
  })
})

describe('a failed save', () => {
  it('shows the save error and retries the same body', async () => {
    const failure: ApiReply = {
      status: 500,
      data: { status: 500, code: 'internal_error', detail: '', params: {}, errors: [] },
    }
    const requests = await renderTags({ [apiKey('POST', TAGS_PATH)]: failure })
    const dialog = await openNewTag()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Podróże' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))

    expect(await screen.findByText('Nie udało się zapisać tagu.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ponów' }))

    await waitFor(() => {
      expect(requests.filter((request) => request.method === 'POST')).toHaveLength(2)
    })
    const bodies = requests
      .filter((request) => request.method === 'POST')
      .map((request) => JSON.parse(request.data as string) as unknown)
    expect(bodies[0]).toEqual(bodies[1])
  })
})

describe('deleting a tag', () => {
  it('asks with the task count and sends the delete request', async () => {
    const requests = await renderTags()
    fireEvent.click(screen.getByRole('button', { name: 'Akcje tagu „Dom”' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń' }))

    const dialog = await screen.findByRole('dialog', { name: 'Usunąć tag „Dom”?' })
    expect(
      within(dialog).getByText(
        'Tag zostanie odłączony od 4 zadań. Same zadania nie zostaną usunięte.',
      ),
    ).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń tag' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', tagPath(TAG_HOME.id))).toBe(true)
    })
  })

  it('deletes from the editor footer as well', async () => {
    const requests = await renderTags()
    const editor = await openRename()

    fireEvent.click(within(editor).getByRole('button', { name: 'Usuń tag' }))
    const dialog = await screen.findByRole('dialog', { name: 'Usunąć tag „Dom”?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń tag' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'DELETE', tagPath(TAG_HOME.id))).toBe(true)
    })
  })
})

describe('validation and server errors', () => {
  it('blocks a name that matches the catalog after trim and case folding', async () => {
    const requests = await renderTags()
    const dialog = await openNewTag()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: ' dom ' } })

    expect(await within(dialog).findByText('Tag o tej nazwie już istnieje.')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))
    expect(hasRequest(requests, 'POST', TAGS_PATH)).toBe(false)
  })
})

describe('server errors', () => {
  it('shows the server 409 under the field and keeps the entered data', async () => {
    const conflict: ApiReply = {
      status: 409,
      data: {
        status: 409,
        code: 'tag_name_taken',
        detail: '',
        params: {},
        errors: [{ pointer: '/name', code: 'tag_name_taken', params: {} }],
      },
    }
    const requests = await renderTags({ [apiKey('POST', TAGS_PATH)]: conflict })
    const dialog = await openNewTag()
    const input = within(dialog).getByRole('textbox')

    fireEvent.change(input, { target: { value: 'Podróże' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))

    expect(await within(dialog).findByText('Tag o tej nazwie już istnieje.')).toBeTruthy()
    expect((input as HTMLInputElement).value).toBe('Podróże')
    expect(screen.getByRole('dialog', { name: 'Nowy tag' })).toBeTruthy()
    expect(requests.filter((request) => request.method === 'POST')).toHaveLength(1)
    expect(within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' }).disabled).toBe(
      true,
    )

    fireEvent.change(input, { target: { value: 'Podróże 2' } })
    await waitFor(() => {
      expect(
        within(dialog).getByRole<HTMLButtonElement>('button', { name: 'Utwórz' }).disabled,
      ).toBe(false)
    })
  })
})

describe('a tag removed elsewhere', () => {
  it('refreshes the catalog and shows the not-found message', async () => {
    const missing: ApiReply = {
      status: 404,
      data: { status: 404, code: 'tag_not_found', detail: '', params: {}, errors: [] },
    }
    const requests = await renderTags({ [apiKey('PUT', tagPath(TAG_HOME.id))]: missing })
    const dialog = await openRename()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Mieszkanie' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Zapisz' }))

    expect(await screen.findByText('Nie znaleziono tagu.')).toBeTruthy()
    const loads = requests.filter(
      (request) => request.method === 'GET' && request.url === TAGS_PATH,
    )
    expect(loads.length).toBeGreaterThanOrEqual(2)
  })
})

describe('closing a clean editor', () => {
  it('closes without asking', async () => {
    await renderTags()
    const dialog = await openNewTag()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Nowy tag' })).toBeNull()
    })
    expect(screen.queryByRole('dialog', { name: 'Odrzucić zmiany?' })).toBeNull()
  })
})

describe('dropping a changed draft', () => {
  it('asks and can keep it', async () => {
    await renderTags()
    const dialog = await openNewTag()
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Szkic' } })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    const confirm = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })

    fireEvent.click(within(confirm).getByRole('button', { name: 'Anuluj' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Odrzucić zmiany?' })).toBeNull()
    })
    expect(screen.getByRole('dialog', { name: 'Nowy tag' })).toBeTruthy()
  })

  it('drops a changed draft after confirmation', async () => {
    const requests = await renderTags()
    const dialog = await openNewTag()
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: 'Szkic' } })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Anuluj' }))
    const confirm = await screen.findByRole('dialog', { name: 'Odrzucić zmiany?' })
    fireEvent.click(within(confirm).getByRole('button', { name: 'Odrzuć' }))

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Nowy tag' })).toBeNull()
    })
    expect(hasRequest(requests, 'POST', TAGS_PATH)).toBe(false)
  })
})
