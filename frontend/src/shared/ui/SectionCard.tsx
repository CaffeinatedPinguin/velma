import { Card, Stack, Title } from '@mantine/core'
import type { ReactElement, ReactNode } from 'react'

interface SectionCardProps {
  readonly heading: string
  readonly children: ReactNode
}

// A titled card used by settings sections; the heading comes from i18n, never
// from the theme (ADR 0009).
export function SectionCard({ heading, children }: SectionCardProps): ReactElement {
  return (
    <Card withBorder padding="lg">
      <Stack gap="md">
        <Title order={2} size="h3">
          {heading}
        </Title>
        {children}
      </Stack>
    </Card>
  )
}
