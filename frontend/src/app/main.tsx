import '@fontsource/geist/400.css'
import '@fontsource/geist/500.css'
import '@fontsource/geist/600.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createAppTheme } from '../shared/theme'
import '../shared/theme/base.css'
import './i18n'
import { createQueryClient } from './queryClient'
import { createAppRouter } from './router'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element not found')
}

const queryClient = createQueryClient()
const router = createAppRouter(queryClient)
const appTheme = createAppTheme()

createRoot(rootElement).render(
  <StrictMode>
    <MantineProvider
      theme={appTheme.theme}
      cssVariablesResolver={appTheme.cssVariablesResolver}
      defaultColorScheme="auto"
    >
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </MantineProvider>
  </StrictMode>,
)
