import { Stack } from '@mantine/core'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import type { GetMeResponse } from '../../../shared/api/generated/types'
import { LanguageThemeCard } from './LanguageThemeCard'
import { ProfileDetailsCard } from './ProfileDetailsCard'
import { RegionalPreferencesCard } from './RegionalPreferencesCard'

// `/settings` composes these public sections; each card reads its own data and
// keeps the loading and error states of the old standalone screens. The signed-in
// person comes from the route so the profile feature keeps no auth dependency.
export function ProfileSettings({
  person,
}: {
  readonly person: UseQueryResult<GetMeResponse>
}): ReactElement {
  return (
    <Stack gap="lg">
      <ProfileDetailsCard person={person} />
      <RegionalPreferencesCard />
      <LanguageThemeCard />
    </Stack>
  )
}
