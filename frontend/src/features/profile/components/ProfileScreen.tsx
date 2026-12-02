import type { ReactElement } from 'react'
import { useProfileScreen } from '../useProfileScreen'
import { ProfileView } from './ProfileView'

// The container reads the queries and the mutations; the view only renders.
export function ProfileScreen(): ReactElement {
  const model = useProfileScreen()
  return <ProfileView model={model} />
}
