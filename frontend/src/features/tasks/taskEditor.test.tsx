import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { startEditing } from '../../test/startEditing'
import type { ApiResponder } from '../../test/apiAdapter'
import { LIST_WORK, ME_PATH, PERSON, internalFailure } from '../../test/taskListsApi'
import { TAG_HOME } from '../../test/tagsApi'
import { TASK_TODAY, tasksResponder } from '../../test/tasksApi'
import {
  EDIT_DATASET,
  EDIT_TASK,
  PUT_URL,
  ZONE_DATASET,
  ZONE_POINTER_FAILURE,
  ZONE_TASK,
  findPut,
  openEditor,
  sentPutBody,
} from '../../test/tasksEditorApi'
import { findTodayHeading, renderTaskScreen, setUpTaskScreens } from '../../test/tasksScreen'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskScreens()

describe('opening and saving a task', () => {
  it('saves every field when only the title changes', async () => {
    const requests = await openEditor()
    const title = screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })

    expect(title.value).toBe(EDIT_TASK.title)
    fireEvent.change(title, { target: { value: 'Nowy tytuł' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))

    await waitFor(() => {
      expect(findPut(requests)).toBeDefined()
    })
    expect(sentPutBody(requests)).toMatchObject({
      title: 'Nowy tytuł',
      listId: LIST_WORK.id,
      kanbanColumnId: 'column-1',
      reminders: [15],
      tagIds: [TAG_HOME.id],
      zone: 'Europe/Warsaw',
    })
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})

describe('the merged task row', () => {
  it('opens the editor from the title and keeps the priority mark with its tooltip', async () => {
    renderTaskScreen(
      '/today',
      tasksResponder({
        tasks: [{ ...TASK_TODAY, priority: 'HIGH' as const }],
        occurrences: [],
      }),
    )
    await findTodayHeading()

    const title = await screen.findByRole('button', { name: TASK_TODAY.title })
    const row = title.closest('li')

    if (row === null) {
      throw new Error('The task title is outside a row')
    }

    const mark = within(row).getByRole('img', { name: 'Priorytet wysoki' })

    fireEvent.focusIn(mark)
    expect((await screen.findByRole('tooltip')).textContent).toBe('Priorytet wysoki')

    fireEvent.click(title)
    await startEditing()
    expect(await screen.findByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })).toBeTruthy()
  })
})

describe('the normalized draft', () => {
  it('sends the trimmed text it compares with the stored task', async () => {
    const requests = await openEditor()

    fireEvent.change(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }), {
      target: { value: '  Nowy tytuł  ' },
    })
    fireEvent.change(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Opis' }), {
      target: { value: '  Nowy opis  ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))

    await waitFor(() => {
      expect(findPut(requests)).toBeDefined()
    })
    expect(sentPutBody(requests)).toMatchObject({
      title: 'Nowy tytuł',
      description: 'Nowy opis',
    })
  })

  it('keeps save disabled when only surrounding blanks differ', async () => {
    await openEditor()
    fireEvent.change(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }), {
      target: { value: `${EDIT_TASK.title}   ` },
    })
    fireEvent.change(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Opis' }), {
      target: { value: '   ' },
    })

    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Zapisz' }).disabled).toBe(true)
  })
})

describe('a task with a zone and a due date', () => {
  it('saves with a null zone after the due date is cleared', async () => {
    viewport(PHONE_WIDTH)
    const requests = await openEditor(tasksResponder(ZONE_DATASET), ZONE_TASK.title, '/lists/inbox')

    fireEvent.click(screen.getByRole('button', { name: 'Wszystkie właściwości' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Termin Dziś' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Jutro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Wyczyść' }))
    fireEvent.click(screen.getByRole('button', { name: 'Gotowe' }))
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz zmiany' }))

    await waitFor(() => {
      expect(findPut(requests)).toBeDefined()
    })
    expect(sentPutBody(requests)).toMatchObject({
      startAt: null,
      startDate: null,
      zone: null,
    })
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})

describe('a server error at the zone pointer', () => {
  it('marks the due property and shows the message inside the due sheet', async () => {
    const base = tasksResponder(EDIT_DATASET)
    const responder: ApiResponder = (request) =>
      request.method === 'PUT' ? ZONE_POINTER_FAILURE : base(request)

    await openEditor(responder)
    fireEvent.change(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }), {
      target: { value: 'Inny tytuł' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))

    const dueButton = await screen.findByRole('button', { name: 'Termin: Dziś 18:00' })

    await waitFor(() => {
      expect(dueButton.getAttribute('data-invalid')).toBe('true')
    })
    fireEvent.click(dueButton)
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByText('Strefa czasowa zadania jest nieprawidłowa.')).toBeTruthy()
  })
})

describe('a failed save', () => {
  it('keeps the editor open with the draft', async () => {
    const base = tasksResponder(EDIT_DATASET)
    const responder: ApiResponder = (request) =>
      request.method === 'PUT' ? internalFailure() : base(request)

    await openEditor(responder)
    const title = screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' })

    fireEvent.change(title, { target: { value: 'Niedokończony' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zapisz' }))

    expect(await screen.findByText('Nie udało się zapisać. Spróbuj ponownie.')).toBeTruthy()
    expect(title.value).toBe('Niedokończony')
    expect(screen.getByRole('button', { name: 'Ponów' })).toBeTruthy()
  })
})

describe('deleting a task', () => {
  it('deletes it after the confirmation in the dialog', async () => {
    const requests = await openEditor()

    fireEvent.click(screen.getByRole('button', { name: 'Usuń' }))
    const dialog = await screen.findByRole('dialog')

    expect(within(dialog).getByText('Usunąć zadanie „Zamówić materiały”?')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: 'Usuń' }))

    await waitFor(() => {
      expect(
        requests.some((request) => request.method === 'DELETE' && request.url === PUT_URL),
      ).toBe(true)
    })
    await waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    })
  })
})

describe('the footer actions', () => {
  it('offers save changes on the phone', async () => {
    viewport(PHONE_WIDTH)
    await openEditor()
    expect(screen.getByRole('button', { name: 'Zapisz zmiany' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Zapisz' })).toBeNull()
  })
})

describe('the property values', () => {
  it('shows set values with their unit and leaves an empty field as the icon alone', async () => {
    await openEditor(
      tasksResponder({
        tasks: [{ ...EDIT_TASK, reminders: [15, 60] }],
        occurrences: [],
      }),
    )
    const due = await screen.findByRole('button', { name: 'Termin: Dziś 18:00' })

    expect(due.textContent).toBe('Dziś 18:00')
    const priority = screen.getByRole('button', { name: 'Priorytet: Niski' })

    expect(priority.textContent).toBe('Niski')
    expect(priority.getAttribute('data-priority')).toBe('LOW')
    const reminders = screen.getByRole('button', { name: 'Przypomnienia: 15 min, 1 godz.' })

    expect(reminders.textContent).toBe('15 min, 1 godz.')
    const tags = await screen.findByRole('button', { name: 'Tagi: Dom' })

    expect(tags.textContent).toBe('Dom')
    const recurrence = screen.getByRole('button', { name: 'Powtarzanie: brak' })

    expect(recurrence.textContent).toBe('')
  })

  it('keeps every empty property as an icon and says its name in the tooltip', async () => {
    await openEditor(tasksResponder({ tasks: [TASK_TODAY], occurrences: [] }))
    for (const text of ['Powtarzanie: brak', 'Przypomnienia: brak', 'Tagi: brak']) {
      const button = await screen.findByRole('button', { name: text })

      expect(button.textContent).toBe('')
      fireEvent.focusIn(button)
      expect((await screen.findByRole('tooltip')).textContent).toBe(text)
      fireEvent.focusOut(button)
      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).toBeNull()
      })
    }

    expect(screen.getByRole('button', { name: 'Lista: Skrzynka' }).textContent).toBe('Skrzynka')
  })
})

describe('the property tooltips', () => {
  it('shows the field name and the set value on focus', async () => {
    await openEditor()
    const tooltips = [
      'Termin: Dziś 18:00',
      'Lista: Praca',
      'Priorytet: Niski',
      'Powtarzanie: brak',
      'Przypomnienia: 15 min',
      'Tagi: Dom',
    ]

    for (const text of tooltips) {
      const button = await screen.findByRole('button', { name: text })

      fireEvent.focusIn(button)
      expect((await screen.findByRole('tooltip')).textContent).toBe(text)
      fireEvent.focusOut(button)
      await waitFor(() => {
        expect(screen.queryByRole('tooltip')).toBeNull()
      })
    }
  })

  it('speaks English for a person who reads English', async () => {
    const base = tasksResponder(EDIT_DATASET)
    const responder: ApiResponder = (request) =>
      request.method === 'GET' && request.url === ME_PATH
        ? { status: 200, data: { ...PERSON, language: 'EN' } }
        : base(request)

    renderTaskScreen('/today', responder)
    await screen.findByRole('heading', { level: 1, name: 'Today' })
    fireEvent.click(await screen.findByRole('button', { name: EDIT_TASK.title }))
    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }))
    await screen.findByRole<HTMLInputElement>('textbox', { name: 'Title' })
    const button = await screen.findByRole('button', { name: 'Due: Today 18:00' })

    fireEvent.focusIn(button)
    expect((await screen.findByRole('tooltip')).textContent).toBe('Due: Today 18:00')
  })
})

describe('the phone all properties', () => {
  it('expands inside the page and keeps every label apart from its value', async () => {
    viewport(PHONE_WIDTH)
    await openEditor()
    const toggle = screen.getByRole('button', { name: 'Wszystkie właściwości' })

    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(screen.queryByRole('dialog')).toBeNull()

    const dueRow = await screen.findByRole('button', { name: 'Termin Dziś 18:00' })

    expect(within(dueRow).getByText('Termin')).toBeTruthy()
    expect(within(dueRow).getByText('Dziś 18:00')).toBeTruthy()
    fireEvent.click(dueRow)
    expect(await screen.findByText('Ustaw termin')).toBeTruthy()
  })
})
