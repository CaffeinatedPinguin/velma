import { MantineProvider } from '@mantine/core'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'

export function renderWithProviders(ui: ReactElement): ReturnType<typeof render> {
  // The wrapper option keeps the provider around on rerender; rendering the
  // provider as the root element would drop it when a test rerenders the UI.
  return render(ui, { wrapper: MantineProvider })
}
