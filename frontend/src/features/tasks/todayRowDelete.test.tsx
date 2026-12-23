import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import { renderApp } from '../../test/renderApp'
import { TASKS_PATH, tasksResponder } from '../../test/tasksApi'
import { setUpTaskScreens } from '../../test/tasksScreen'

setUpTaskScreens()

describe.each(['/today', '/upcoming'])('the row menu on %s', (path) => {
  it('deletes a task after a confirmation', async () => {
    const requests = mockApi(tasksResponder())

    renderApp(path)

    const [menu] = await screen.findAllByRole('button', { name: /^Akcje zadania/ })

    if (menu === undefined) {
      throw new Error('no task row menu')
    }

    fireEvent.click(menu)
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Usuń' }))
    const dialog = await screen.findByRole('dialog')

    expect(requests.some((request) => request.method === 'DELETE')).toBe(false)
    fireEvent.click(within(dialog).getByRole('button', { name: /Usuń/ }))

    await waitFor(() => {
      expect(
        requests.some(
          (request) => request.method === 'DELETE' && request.url.startsWith(`${TASKS_PATH}/`),
        ),
      ).toBe(true)
    })
  })
})
