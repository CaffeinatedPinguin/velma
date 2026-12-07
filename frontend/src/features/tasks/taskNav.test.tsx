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

  it('links Today and Upcoming in the phone footer, without Upcoming in the More sheet', async () => {
    viewport(PHONE_WIDTH)
    mockApi(tasksResponder())
    renderTaskRoute('/')

    const today = await screen.findByRole('link', { name: 'Dziś' })
    expect(today.getAttribute('href')).toBe('/today')
    const upcoming = screen.getByRole('link', { name: 'Nadchodzące' })
    expect(upcoming.getAttribute('href')).toBe('/upcoming')
    fireEvent.click(screen.getByRole('button', { name: 'Więcej' }))

    const sheet = await screen.findByRole('dialog', { name: 'Więcej' })
    expect(within(sheet).queryByRole('link', { name: 'Nadchodzące' })).toBeNull()
  })
})
