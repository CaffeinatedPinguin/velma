import { Button, Text, Title } from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import type { ReactElement, ReactNode } from 'react'
import { HeaderSlot } from './HeaderSlot'
import { TooltipActionIcon } from './TooltipActionIcon'
import { TOUCH_TARGET_REM } from './tokens'
import styles from './page.module.css'

interface PageHeaderProps {
  readonly title: string
  /** The date or count next to the title; null while it is not known yet. */
  readonly meta: ReactNode
  readonly action?: ReactNode
  /** A control that stays on the title line, also on the phone. */
  readonly titleAction?: ReactNode
  /** "Add": a button on the right on a desktop and an icon beside the title on a phone. */
  readonly add?: { readonly label: string; readonly onClick: () => void }
}

function AddAction({ label, onClick }: NonNullable<PageHeaderProps['add']>): ReactElement {
  return (
    <span className={styles.phoneAdd}>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        size={TOUCH_TARGET_REM}
        label={label}
        onClick={onClick}
      >
        <IconPlus size="1.25rem" aria-hidden />
      </TooltipActionIcon>
    </span>
  )
}

/**
 * The title with its date or count on one line and an optional control on the right.
 * On the phone the title line is the top bar and the control gets its own row under
 * it (task mockups).
 */
export function PageHeader({
  title,
  meta,
  action,
  titleAction,
  add,
}: PageHeaderProps): ReactElement {
  return (
    <div className={styles.screenHeader}>
      <div className={`app-page-header ${styles.screenHeaderTitle ?? ''}`}>
        <Title order={1} lineClamp={2}>
          {title}
        </Title>
        {meta === null ? null : (
          <Text component="span" className={styles.screenHeaderMeta}>
            {meta}
          </Text>
        )}
        {titleAction}
        {add === undefined ? null : <AddAction {...add} />}
        <HeaderSlot />
      </div>
      {action === undefined && add === undefined ? null : (
        <div className={styles.screenHeaderAction}>
          {action}
          {add === undefined ? null : (
            <Button
              visibleFrom="sm"
              leftSection={<IconPlus size="1rem" aria-hidden />}
              onClick={add.onClick}
            >
              {add.label}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
