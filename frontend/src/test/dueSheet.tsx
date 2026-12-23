import { QueryClientProvider } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { fireEvent, screen, within } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { vi } from 'vitest'
import type { Mock } from 'vitest'
import i18n from '../app/i18n'
import { createQueryClient } from '../app/queryClient'
import { TaskDueSheet } from '../features/tasks'
import type { TaskDueValue } from '../features/tasks'
import type { DueSheetResult } from '../features/tasks/due/useDueDraft'
import type { Recurrence } from '../shared/api/generated/enums'
import type { Language } from '../shared/i18n/language'
import { renderWithProviders } from './providers'

export const FROZEN_NOW = '2026-12-05T12:00:00Z'
export const TEST_ZONE = 'UTC'

export interface DueSheetOptions {
  readonly value?: TaskDueValue
  readonly reminders?: readonly number[]
  readonly recurrence?: Recurrence | null
  readonly timeZone?: string
  readonly fieldError?: string | undefined
  readonly remindersFieldError?: string | undefined
  readonly recurrenceFieldError?: string | undefined
}

export interface DueSheetHandle {
  readonly onClose: Mock<() => void>
  readonly onConfirm: Mock<(value: TaskDueValue) => void>
  readonly onResult: Mock<(result: DueSheetResult) => void>
  readonly rerender: (options: DueSheetOptions) => void
}

function sheetElement(
  client: QueryClient,
  options: DueSheetOptions,
  handle: Pick<DueSheetHandle, 'onClose' | 'onConfirm' | 'onResult'>,
): ReactElement {
  return (
    <QueryClientProvider client={client}>
      <TaskDueSheet
        value={options.value ?? null}
        reminders={options.reminders ?? []}
        recurrence={options.recurrence ?? null}
        timeZone={options.timeZone ?? TEST_ZONE}
        fieldErrors={{
          due: options.fieldError,
          reminders: options.remindersFieldError,
          recurrence: options.recurrenceFieldError,
        }}
        onClose={handle.onClose}
        onConfirm={(result: DueSheetResult) => {
          handle.onResult(result)
          handle.onConfirm(result.value)
        }}
      />
    </QueryClientProvider>
  )
}

export function renderDueSheet(options: DueSheetOptions = {}): DueSheetHandle {
  const onClose = vi.fn<() => void>()
  const onConfirm = vi.fn<(value: TaskDueValue) => void>()
  const onResult = vi.fn<(result: DueSheetResult) => void>()
  const client = createQueryClient()
  let current = options
  const handle = { onClose, onConfirm, onResult }
  const view: RenderResult = renderWithProviders(sheetElement(client, current, handle))

  return {
    ...handle,
    rerender: (next) => {
      current = { ...current, ...next }
      view.rerender(sheetElement(client, current, handle))
    },
  }
}

export function press(name: string): void {
  fireEvent.click(screen.getByRole('button', { name }))
}

/** A main-sheet button; the desktop panel's region holds the other one. */
export function sheetButton(name: string): HTMLElement {
  const button = screen
    .getAllByRole('button', { name })
    .find((candidate) => candidate.closest('[role="region"]') === null)

  if (button === undefined) {
    throw new Error(`No main-sheet button named ${name}`)
  }

  return button
}

export function pressSheet(name: string): void {
  fireEvent.click(sheetButton(name))
}

/** The nested panel's button is the last one with that name. */
export function pressLast(name: string): void {
  const buttons = screen.getAllByRole('button', { name })
  const button = buttons.at(-1)

  if (button === undefined) {
    throw new Error(`No button named ${name}`)
  }

  fireEvent.click(button)
}

/** The main sheet's button comes before the nested panel's button in the DOM. */
export function isDisabled(name: string): boolean {
  const button = screen.getAllByRole('button', { name })[0]

  if (button === undefined) {
    throw new Error(`No button named ${name}`)
  }

  return button.hasAttribute('disabled')
}

export function openDatePanel(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: /^Data/ }))

  return screen.getByRole('region', { name: 'Data' })
}

export function openTimePanel(): HTMLElement {
  fireEvent.click(screen.getByRole('button', { name: /^Czas/ }))

  return screen.getByRole('region', { name: 'Czas' })
}

export function dayButton(name: string): HTMLElement {
  return screen.getByRole('button', { name })
}

export function panelRadio(panel: HTMLElement, name: string): HTMLElement {
  return within(panel).getByLabelText(name)
}

export function presetButtons(): HTMLElement[] {
  return screen.getAllByRole('button', {
    name: /^(Dziś|Jutro|Ten weekend|Następny tydzień)$/,
  })
}

export async function useLanguage(language: Language): Promise<void> {
  await i18n.changeLanguage(language)
}
