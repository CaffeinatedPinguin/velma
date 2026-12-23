import { MantineProvider } from '@mantine/core'
import { QueryClientProvider } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import { createElement } from 'react'
import { createApp } from '../app/createApp'
import type { AppRouter } from '../app/router'

export interface RenderedApp extends RenderResult {
  queryClient: QueryClient
  router: AppRouter
}

export interface RenderAppOptions {
  // Runs before the first render, so a test can watch the router from the very
  // first navigation, including a redirect that runs on mount.
  beforeRender?: (router: AppRouter) => void
}

export function renderApp(path = '/', options: RenderAppOptions = {}): RenderedApp {
  const { queryClient, router } = createApp(createMemoryHistory({ initialEntries: [path] }))

  options.beforeRender?.(router)
  const app = createElement(MantineProvider, {
    // Mantine disables transitions and portals in the test environment; jsdom
    // also has no layout, so a Tooltip needs env="test" to stay visible.
    env: 'test',
    children: createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RouterProvider, { router }),
    ),
  })
  const result = render(app)

  return { ...result, queryClient, router }
}
