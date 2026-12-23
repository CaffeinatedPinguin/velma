import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { PaymentsRoutePath } from '../model'
import { ServiceTargetKind } from './model'
import type { ServiceTarget } from './model'
import type { ServicesSearch } from './searchState'

export interface ServiceNavigation {
  /** True while the person is asked whether to drop a changed draft. */
  readonly asking: boolean
  /** Goes to a screen; over a changed draft it asks once first. */
  readonly open: (target: ServiceTarget) => void
  /** Goes at once: after a save, or when the draft was already dropped. */
  readonly go: (target: ServiceTarget) => void
  /** Changes the status or the filters in the address, keeping the open service. */
  readonly setSearch: (search: ServicesSearch) => void
  readonly setDirty: (dirty: boolean) => void
  readonly cancel: () => void
  readonly confirm: () => void
}

function sameTarget(left: ServiceTarget, right: ServiceTarget): boolean {
  if (left.kind !== right.kind) {
    return false
  }

  return 'id' in left && 'id' in right ? left.id === right.id : true
}

type Navigate = ReturnType<typeof useNavigate>

/** Opens the address of a target; no draft is asked about here. */
function navigateTo(navigate: Navigate, target: ServiceTarget, search: ServicesSearch): void {
  switch (target.kind) {
    case ServiceTargetKind.NONE:
      void navigate({ to: PaymentsRoutePath.SERVICES, search })
      break
    case ServiceTargetKind.NEW:
      void navigate({ to: PaymentsRoutePath.SERVICE_NEW, search })
      break
    case ServiceTargetKind.DETAIL:
      void navigate({
        to: PaymentsRoutePath.SERVICE_DETAIL,
        params: { serviceId: target.id },
        search,
      })
      break
    case ServiceTargetKind.EDIT:
      void navigate({
        to: PaymentsRoutePath.SERVICE_EDIT,
        params: { serviceId: target.id },
        search,
      })
      break
  }
}

/** Moves between the list, a new service, the details and the form; a changed draft blocks a switch. */
export function useServiceNavigation(
  current: ServiceTarget,
  search: ServicesSearch,
): ServiceNavigation {
  const navigate = useNavigate()
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState<ServiceTarget | null>(null)
  const go = (target: ServiceTarget): void => {
    setDirty(false)
    setPending(null)
    navigateTo(navigate, target, search)
  }

  return {
    asking: pending !== null,
    open: (target) => {
      if (sameTarget(current, target)) {
        return
      }

      if (dirty) {
        setPending(target)
      } else {
        go(target)
      }
    },
    go,
    setSearch: (next) => {
      navigateTo(navigate, current, next)
    },
    setDirty,
    cancel: () => {
      setPending(null)
    },
    confirm: () => {
      if (pending !== null) {
        go(pending)
      }
    },
  }
}
