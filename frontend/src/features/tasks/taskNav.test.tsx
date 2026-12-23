import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockApi } from '../../test/apiAdapter'
import { tasksResponder } from '../../test/tasksApi'
import { renderTaskRoute, setUpTaskScreens } from '../../test/tasksScreen'
import { PHONE_WIDTH, viewport } from '../../test/viewport'

setUpTaskScreens()

describe('the task destinations in the shell', () => {
  it('links Today and Upcoming in the desktop sidebar', async () => {
    mockApi(tasksResponder())
    renderTaskRoute('/')

    const today = await screen.findByRole('link', { name: 'Dziś' })

    expect(today.getAttribute('href')).toBe('/today')
    expect(screen.getByRole('link', { name: 'Nadchodzące' }).getAttribute('href')).toBe('/upcoming')
  })

  it('keeps Upcoming in the Lists sheet on the phone and Today in the footer', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderTaskRoute('/')

    const today = await screen.findByRole('link', { name: 'Dziś' })

    expect(today.getAttribute('href')).toBe('/today')
    expect(screen.queryByRole('link', { name: 'Nadchodzące' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Listy' }))

    const sheet = await screen.findByRole('dialog', { name: 'Listy' })

    expect(within(sheet).getByRole('link', { name: 'Nadchodzące' }).getAttribute('href')).toBe(
      '/upcoming',
    )
  })
})
