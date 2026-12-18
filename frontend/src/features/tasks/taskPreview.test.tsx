import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { startEditing } from '../../test/startEditing'
import { tasksResponder } from '../../test/tasksApi'
import { EDIT_DATASET, EDIT_TASK } from '../../test/tasksEditorApi'
import { findTodayHeading, renderTaskScreen, setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

describe('an opened task', () => {
  it('is read-only until Edytuj', async () => {
    renderTaskScreen('/today', tasksResponder(EDIT_DATASET))
    await findTodayHeading()
    fireEvent.click(await screen.findByRole('button', { name: EDIT_TASK.title }))
    expect(await screen.findByRole('region', { name: 'Zadanie' })).toBeTruthy()
    expect(screen.queryByRole('textbox', { name: 'Tytuł' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Zapisz' })).toBeNull()

    await startEditing()
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Tytuł' }).value).toBe(
      EDIT_TASK.title,
    )
  })
})
