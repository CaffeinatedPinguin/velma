import { IconChevronDown, IconChevronsUp, IconEqual, IconMinus } from '@tabler/icons-react'
import type { Icon } from '@tabler/icons-react'
import type { TaskPriority } from '../../../shared/api/generated/types'

/** One shape per priority, so it never relies on colour alone (ADR 0009). */
export const PRIORITY_ICON: Readonly<Record<TaskPriority, Icon>> = {
  NONE: IconMinus,
  LOW: IconChevronDown,
  MEDIUM: IconEqual,
  HIGH: IconChevronsUp,
}
