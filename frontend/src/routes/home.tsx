import { createRoute } from '@tanstack/react-router'
import type { ReactElement } from 'react'
import { rootRoute } from './__root'

const homeHeading = 'velma'
const homeIntro = 'Notes, tags, tasks and payments in one place.'

export const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
})

function HomePage(): ReactElement {
  return (
    <main>
      <h1>{homeHeading}</h1>
      <p>{homeIntro}</p>
    </main>
  )
}
