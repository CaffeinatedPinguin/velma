import { createRoute } from '@tanstack/react-router'
import { AppShellLayout } from '../app/shell'
import { rootRoute } from './__root'
import { requireSession } from './guards'

// One protected layout route: a single guard and a single `me` query serve every
// page that renders inside the shell (ADR 0008, "Sesja i nawigacja").
export const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: requireSession,
  component: AppShellLayout,
})
