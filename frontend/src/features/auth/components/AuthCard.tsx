import { Box } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'

/** The login and logged-out content in one centred column (docs/specs/screens/login.html). */
export function AuthCard({ children }: { readonly children: ReactNode }): ReactElement {
  return (
    <Box maw="var(--app-size-auth-card)" mx="auto" py="xl" px="md">
      {children}
    </Box>
  )
}
