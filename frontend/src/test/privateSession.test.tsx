import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { webcrypto } from 'node:crypto'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../app/i18n'
import { changePassword, createKey, openKey, openText, sealText } from '../features/vault/crypto'
import type { StoredKey } from '../features/vault/crypto'
import { seal } from '../features/notes/api/sealing'
import { closeSession, currentSession, holdSession, openSession } from '../features/vault/session'
import { hasPrivateAccess } from '../shared/api/privateAccess'
import { Language } from '../shared/i18n/language'
import { mockApi, restoreApi } from './apiAdapter'
import type { ApiResponder } from './apiAdapter'
import { createNotesApi } from './notesApi'
import { renderApp } from './renderApp'
import { DESKTOP_WIDTH, viewport } from './viewport'

const PERSON = '99999999-9999-4999-8999-999999999999'
const PASSWORD = 'zażółć gęślą jaźń 12'
const VAULT_PATH = ['', 'api', 'v1', 'vault'].join('/')
// The lock ticks once a second, and the key derivation shares the CPU with the other test files.
const TICK_WAIT = { timeout: 8000 }
const SLOW_TEST_MS = 20_000

// jsdom has no SubtleCrypto; the browser's API is the one Node implements.
beforeAll(() => {
  Object.defineProperty(globalThis.crypto, 'subtle', {
    value: webcrypto.subtle,
    configurable: true,
  })
})

describe('the cryptography of the private session', () => {
  it('returns Polish letters and every white space unchanged', async () => {
    const stored = await createKey(PASSWORD, PERSON)
    const key = await openKey(stored, PASSWORD, PERSON)
    const text = { title: 'Zażółć', content: '  linia\n\n\tdruga 🙂  ' }

    const sealed = await sealText(key, PERSON, text)

    expect(await openText(key, PERSON, sealed)).toEqual(text)
    expect(await sealText(key, PERSON, text)).not.toBe(sealed)
  })

  it('rejects a wrong password, another person and a changed byte', async () => {
    const stored = await createKey(PASSWORD, PERSON)
    const key = await openKey(stored, PASSWORD, PERSON)
    const sealed = await sealText(key, PERSON, { title: null, content: 'tajne' })
    const changed = `${sealed.slice(0, -6)}${sealed.at(-6) === 'A' ? 'B' : 'A'}${sealed.slice(-5)}`

    await expect(openKey(stored, 'inne hasło 1234', PERSON)).rejects.toThrow()
    await expect(openText(key, 'ktoś inny', sealed)).rejects.toThrow()
    await expect(openText(key, PERSON, changed)).rejects.toThrow()
  })

  it('keeps the old cipher texts readable after a password change', async () => {
    const stored = await createKey(PASSWORD, PERSON)
    const key = await openKey(stored, PASSWORD, PERSON)
    const sealed = await sealText(key, PERSON, { title: null, content: 'tajne' })

    const next = await changePassword(
      stored,
      { current: PASSWORD, next: 'nowe długie hasło' },
      PERSON,
    )

    const reopened = await openKey(next, 'nowe długie hasło', PERSON)

    expect((await openText(reopened, PERSON, sealed)).content).toBe('tajne')
    await expect(openKey(next, PASSWORD, PERSON)).rejects.toThrow()
  })

  it('refuses key derivation parameters below the minimum', async () => {
    const stored = await createKey(PASSWORD, PERSON)

    await expect(openKey({ ...stored, iterations: 1 }, PASSWORD, PERSON)).rejects.toThrow()
  })
})

function vaultResponder(events: string[]): ApiResponder {
  const notes = createNotesApi()
  let stored: StoredKey | null = null

  return (request) => {
    if (request.url === `${VAULT_PATH}/events`) {
      events.push((JSON.parse(String(request.data)) as { event: string }).event)

      return { status: 204 }
    }

    if (request.url === VAULT_PATH && request.method === 'POST') {
      stored = JSON.parse(String(request.data)) as StoredKey

      return { status: 201 }
    }

    if (request.url === VAULT_PATH) {
      return stored === null ? { status: 404 } : { status: 200, data: stored }
    }

    return notes.respond(request)
  }
}

function currentKey(): CryptoKey {
  const session = currentSession()

  if (session === null) {
    throw new Error('Locked')
  }

  return session.key
}

async function setPasswordAndUnlock(): Promise<void> {
  fireEvent.click(await screen.findByRole('button', { name: 'Sesja prywatna' }))
  const dialog = await screen.findByRole('dialog', { name: 'Sesja prywatna' })
  const fields = {
    first: await within(dialog).findByLabelText('Nowe hasło'),
    repeated: within(dialog).getByLabelText('Powtórz nowe hasło'),
  }

  fireEvent.change(fields.first, { target: { value: PASSWORD } })
  fireEvent.change(fields.repeated, { target: { value: PASSWORD } })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Ustaw i odblokuj' }))
  await screen.findByRole('button', { name: /pozostało/ })
}

describe('what leaves the browser', () => {
  afterEach(() => {
    closeSession()
  })

  it('sends the title and content of an encrypted note only as cipher text', async () => {
    const stored = await createKey(PASSWORD, PERSON)

    openSession(await openKey(stored, PASSWORD, PERSON), PERSON, 15)
    const request = { title: 'Tajny tytuł', content: 'tajna treść', tagIds: [], listId: null }

    const sent = await seal(request, true)

    expect(JSON.stringify(sent)).not.toContain('taj')
    expect(Object.keys(sent).sort()).toEqual(['cipherText', 'listId', 'tagIds'])
    const opened = await openText(currentKey(), PERSON, sent.cipherText ?? '')

    expect(opened).toEqual({ title: 'Tajny tytuł', content: 'tajna treść' })
    expect(await seal(request, false)).toBe(request)
  })
})

async function freshScreen(): Promise<void> {
  await i18n.changeLanguage(Language.PL)
  viewport(DESKTOP_WIDTH)
}

function leaveScreen(): void {
  cleanup()
  closeSession()
  restoreApi()
  vi.useRealTimers()
}

describe('unlocking in the app', () => {
  beforeEach(freshScreen)
  afterEach(leaveScreen)

  it('keeps the lock button visible with a mouse', async () => {
    mockApi(vaultResponder([]))
    renderApp('/notes')
    const button = await screen.findByRole('button', { name: 'Sesja prywatna' })

    // The touch target token is 0 with a precise pointer, so it must never size the button.
    expect(button.getAttribute('style')).toContain('--app-size-control-desktop')
    expect(button.getAttribute('style')).not.toContain('--app-size-hit-min')
  })

  it('unlocks with the first password and records it', async () => {
    const events: string[] = []

    mockApi(vaultResponder(events))
    renderApp('/notes')
    await setPasswordAndUnlock()

    expect(events).toEqual(['UNLOCKED'])
    expect(hasPrivateAccess()).toBe(true)
  })

  it('locks on request and stops asking for encrypted data', async () => {
    const events: string[] = []

    mockApi(vaultResponder(events))
    renderApp('/notes')
    await setPasswordAndUnlock()
    fireEvent.click(screen.getByRole('button', { name: /pozostało/ }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Zablokuj' }))

    await waitFor(() => {
      expect(events).toEqual(['UNLOCKED', 'LOCKED_BY_USER'])
    })
    expect(currentSession()).toBeNull()
    expect(hasPrivateAccess()).toBe(false)
  })
})

describe('the end of the unlocked time', () => {
  beforeEach(freshScreen)
  afterEach(leaveScreen)

  it(
    'locks after a held draft is released past the end',
    async () => {
      const events: string[] = []

      mockApi(vaultResponder(events))
      renderApp('/notes')
      await setPasswordAndUnlock()
      const release = holdSession()

      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 3_600_000 })
      await screen.findByRole('button', { name: /Czeka na zapis/ }, TICK_WAIT)
      expect(currentSession()).not.toBeNull()
      release()

      await waitFor(() => {
        expect(currentSession()).toBeNull()
      }, TICK_WAIT)
    },
    SLOW_TEST_MS,
  )
})

describe('extending the unlocked time', () => {
  beforeEach(freshScreen)
  afterEach(leaveScreen)

  it(
    'extends the time and locks when it is over, also after sleep',
    async () => {
      const events: string[] = []

      mockApi(vaultResponder(events))
      renderApp('/notes')
      await setPasswordAndUnlock()
      const first = currentSession()?.expiresAt ?? 0

      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 60_000 })
      fireEvent.click(screen.getByRole('button', { name: /pozostało/ }))
      fireEvent.click(await screen.findByRole('menuitem', { name: 'Przedłuż o 15 min' }))
      expect(currentSession()?.expiresAt).toBeGreaterThan(first)
      // The tab slept past the end: the next tick sees it.
      vi.setSystemTime(Date.now() + 3_600_000)

      await waitFor(() => {
        expect(events).toEqual(['UNLOCKED', 'LOCKED_BY_TIMEOUT'])
      }, TICK_WAIT)
      expect(currentSession()).toBeNull()
    },
    SLOW_TEST_MS,
  )
})
