import { Menu, Tooltip, UnstyledButton } from '@mantine/core'
import { IconCheck, IconLayoutList } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactElement, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotesPath, MODULES } from './modules'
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
  const notesActive = isNotesPath(pathname)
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
        {MODULES.map((module) => (
          <ModuleItem
            key={module.to}
            to={module.to}
            icon={<module.icon size={ICON_SIZE} aria-hidden />}
            label={t(module.label)}
            active={module.isActive(pathname)}
          />
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}
