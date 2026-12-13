import { cleanup, fireEvent, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import type { TagResponse } from '../../shared/api/generated/types'
import { Language } from '../../shared/i18n/language'
import { apiKey, restoreApi } from '../../test/apiAdapter'
import { TAGS_PATH, hasRequest } from '../../test/tagsApi'
import { openNewTag, renderTags, sentBody } from '../../test/tagsScreen'
import { DESKTOP_WIDTH, viewport } from '../../test/viewport'

const CREATED: TagResponse = { id: 'tag-created', name: 'Podróże', color: null, usageCount: 0 }

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
})

afterEach(() => {
  cleanup()
  restoreApi()
  viewport(DESKTOP_WIDTH)
})

// The server drops one leading `#` from the body it receives, so the form must
// judge and send the name the server stores, not a draft that changes on save.
describe('a tag name with two leading hashes', () => {
  it('finds the duplicate under the name the server stores', async () => {
    const requests = await renderTags()
    const dialog = await openNewTag()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: '##Dom' } })

    expect(await within(dialog).findByText('Tag o tej nazwie już istnieje.')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))
    expect(hasRequest(requests, 'POST', TAGS_PATH)).toBe(false)
  })

  it('sends the name the server stores', async () => {
    const requests = await renderTags({
      [apiKey('POST', TAGS_PATH)]: { status: 201, data: CREATED },
    })
    const dialog = await openNewTag()

    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: '##Podróże' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Utwórz' }))

    await waitFor(() => {
      expect(hasRequest(requests, 'POST', TAGS_PATH)).toBe(true)
    })
    expect(sentBody(requests, 'POST')).toEqual({ name: 'Podróże', color: null })
  })
})
