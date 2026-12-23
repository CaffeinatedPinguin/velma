import { ServiceListState } from './api/services.api'
import type { ServiceFilters } from './filters'
import { SettleMode } from './model'

/** What the address keeps of the list: the status and the filters (see `servicesSearchSchema`). */
export interface ServicesSearch {
  state?: string
  tags?: string[]
  methods?: string[]
  settle?: string[]
}

/** The status of the address; anything else is the default, the active services. */
export function listStateOf(search: ServicesSearch): ServiceListState {
  const found = Object.values(ServiceListState).find((state) => state === search.state)

  return found ?? ServiceListState.ACTIVE
}

export function filtersOf(search: ServicesSearch): ServiceFilters {
  return {
    tagIds: search.tags ?? [],
    methodIds: search.methods ?? [],
    settleModes: (search.settle ?? []).filter(
      (mode): mode is SettleMode => mode === SettleMode.MANUAL || mode === SettleMode.AUTO,
    ),
  }
}

/** The address for a status and filters; the defaults leave no trace in it. */
export function searchOf(state: ServiceListState, filters: ServiceFilters): ServicesSearch {
  return {
    ...(state === ServiceListState.ACTIVE ? {} : { state }),
    ...(filters.tagIds.length === 0 ? {} : { tags: [...filters.tagIds] }),
    ...(filters.methodIds.length === 0 ? {} : { methods: [...filters.methodIds] }),
    ...(filters.settleModes.length === 0 ? {} : { settle: [...filters.settleModes] }),
  }
}
