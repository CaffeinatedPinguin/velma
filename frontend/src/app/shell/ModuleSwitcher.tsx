import { Menu, Tooltip, UnstyledButton } from '@mantine/core'
import { IconCheck, IconLayoutList, IconListCheck, IconNote } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { NoteRoutePath } from '../../features/notes'
import { RoutePath } from '../../shared/routing/paths'
import { BrandMark, TOOLTIP_EVENTS } from '../../shared/ui'
import styles from './shell.module.css'

const ICON_SIZE = '1rem'

interface ModuleItemProps {
  readonly to: string
  readonly icon: ReactNode
  readonly label: string
  readonly active: boolean
}

function ModuleItem({ to, icon, label, active }: ModuleItemProps): ReactElement {
  return (
    <Menu.Item
      component={Link}
      to={to}
      leftSection={icon}
      rightSection={active ? <IconCheck size={ICON_SIZE} aria-hidden /> : null}
      aria-current={active ? 'page' : undefined}
    >
      {label}
    </Menu.Item>
  )
}

/** The logo is the switch between the modules: it opens the list of them. */
export function ModuleSwitcher({ pathname }: { readonly pathname: string }): ReactElement {
  const { t } = useTranslation()
  const notesActive = pathname.startsWith(NoteRoutePath.NOTES)
  const current = t(notesActive ? 'shell.modules.notes' : 'shell.modules.tasks')
  const label = t('shell.switchModule', { module: current })
  return (
    <Menu position="bottom-start" width="target" withinPortal>
      <Tooltip label={label} events={TOOLTIP_EVENTS} withArrow>
        <Menu.Target>
          <UnstyledButton className={styles.switcher} aria-label={label}>
            <BrandMark />
            <IconLayoutList className={styles.icon} aria-hidden />
          </UnstyledButton>
        </Menu.Target>
      </Tooltip>
      <Menu.Dropdown>
        <ModuleItem
          to={RoutePath.TODAY}
          icon={<IconListCheck size={ICON_SIZE} aria-hidden />}
          label={t('shell.modules.tasks')}
          active={!notesActive}
        />
        <ModuleItem
          to={NoteRoutePath.NOTES}
          icon={<IconNote size={ICON_SIZE} aria-hidden />}
          label={t('shell.modules.notes')}
          active={notesActive}
        />
      </Menu.Dropdown>
    </Menu>
  )
}
