import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../app/i18n'
import { createQueryClient } from '../../../app/queryClient'
import { Language } from '../../../shared/i18n/language'
import { mockApi, restoreApi } from '../../../test/apiAdapter'
import { renderWithProviders } from '../../../test/providers'
import { TAG_FINANCE, TAG_HOME, tagResponder } from '../../../test/tagsApi'
import { TagPicker } from './TagPicker'

interface HarnessProps {
  readonly onChange: (value: string[]) => void
}

function Harness({ onChange }: HarnessProps): ReactElement {
  const [value, setValue] = useState<string[]>([TAG_HOME.id])

  return (
    <TagPicker
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange(next)
      }}
    />
  )
}

beforeEach(async () => {
  await i18n.changeLanguage(Language.PL)
})

afterEach(() => {
  cleanup()
  restoreApi()
})

describe('the shared tag picker', () => {
  it('shows the catalog and reports the selected ids', async () => {
    mockApi(tagResponder())
    const onChange = vi.fn()

    renderWithProviders(
      <QueryClientProvider client={createQueryClient()}>
        <Harness onChange={onChange} />
      </QueryClientProvider>,
    )

    expect((await screen.findAllByText(TAG_HOME.name)).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('combobox'))
    fireEvent.click(screen.getByText(TAG_FINANCE.name))

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith([TAG_HOME.id, TAG_FINANCE.id])
    })
    expect(screen.getAllByText(TAG_FINANCE.name).length).toBeGreaterThan(0)
  })
})
