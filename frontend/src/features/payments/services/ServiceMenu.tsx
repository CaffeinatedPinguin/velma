import { Menu } from '@mantine/core'
import {
  IconBan,
  IconCalendarOff,
  IconDots,
  IconPlus,
  IconRefresh,
  IconTrash,
} from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentServiceResponse } from '../../../shared/api/generated/types'
import { TooltipActionIcon } from '../../../shared/ui'
import { DeleteServiceDialog } from './DeleteServiceDialog'
import { EndDateDialog } from './EndDateDialog'
import { canRenew, EndDialogKind, isEnded, ServiceTargetKind } from './model'
import { RenewDialog } from './RenewDialog'
import type { ServiceNavigation } from './useServiceNavigation'

const ICON_SIZE = '1rem'

const Action = {
  ADD_PAYMENT: 'addPayment',
  RENEW: 'renew',
  CANCEL_RENEWAL: 'cancelRenewal',
  END: 'end',
  DELETE: 'delete',
} as const
type Action = (typeof Action)[keyof typeof Action]

interface MenuProps {
  readonly service: PaymentServiceResponse
  readonly today: string
  readonly nav: ServiceNavigation
  /** Opens the additional payment form of this service in the same inspector. */
  readonly onAddPayment: () => void
}

/** Which actions the service allows now: an ended or renewed service offers fewer. */
function allowedActions(service: PaymentServiceResponse): readonly Action[] {
  const ended = isEnded(service.state)
  const actions: Action[] = []
  if (!ended) {
    actions.push(Action.ADD_PAYMENT)
  }
  if (canRenew(service)) {
    actions.push(Action.RENEW)
  }
  if (!ended && service.autoRenew) {
    actions.push(Action.CANCEL_RENEWAL)
  }
  if (!ended) {
    actions.push(Action.END)
  }
  actions.push(Action.DELETE)
  return actions
}

const ICONS = {
  [Action.ADD_PAYMENT]: IconPlus,
  [Action.RENEW]: IconRefresh,
  [Action.CANCEL_RENEWAL]: IconBan,
  [Action.END]: IconCalendarOff,
  [Action.DELETE]: IconTrash,
} as const

function ActionDialog({
  action,
  service,
  today,
  nav,
  onClose,
}: Omit<MenuProps, 'onAddPayment'> & {
  readonly action: Action
  readonly onClose: () => void
}): ReactElement | null {
  const dateDialog = (kind: EndDialogKind): ReactElement => (
    <EndDateDialog service={service} kind={kind} today={today} onClose={onClose} />
  )
  switch (action) {
    case Action.ADD_PAYMENT:
      return null
    case Action.RENEW:
      return (
        <RenewDialog
          service={service}
          today={today}
          onClose={onClose}
          onRenewed={(renewed) => {
            nav.go({ kind: ServiceTargetKind.DETAIL, id: renewed.id })
          }}
        />
      )
    case Action.CANCEL_RENEWAL:
      return dateDialog(EndDialogKind.CANCEL_RENEWAL)
    case Action.END:
      return dateDialog(EndDialogKind.END)
    case Action.DELETE:
      return (
        <DeleteServiceDialog
          service={service}
          onClose={onClose}
          onDeleted={() => {
            nav.go({ kind: ServiceTargetKind.NONE })
          }}
        />
      )
  }
}

function MenuItems({
  service,
  onPick,
}: {
  readonly service: PaymentServiceResponse
  readonly onPick: (action: Action) => void
}): ReactElement {
  const { t } = useTranslation()
  return (
    <Menu.Dropdown>
      {allowedActions(service).map((item) => {
        const Icon = ICONS[item]
        return (
          <Menu.Item
            key={item}
            {...(item === Action.DELETE ? { color: 'red' } : {})}
            leftSection={<Icon size={ICON_SIZE} aria-hidden />}
            onClick={() => {
              onPick(item)
            }}
          >
            {t(`payments.services.menu.${item}`)}
          </Menu.Item>
        )
      })}
    </Menu.Dropdown>
  )
}

/** The "···" menu of the details: add a payment, renew, cancel the renewal, end, delete; each opens its dialog. */
export function ServiceMenu({ service, today, nav, onAddPayment }: MenuProps): ReactElement {
  const { t } = useTranslation()
  const [action, setAction] = useState<Action | null>(null)
  return (
    <>
      <Menu position="bottom-end" withinPortal>
        <Menu.Target>
          <TooltipActionIcon
            variant="subtle"
            color="gray"
            label={t('payments.services.menu.label')}
          >
            <IconDots size={ICON_SIZE} aria-hidden />
          </TooltipActionIcon>
        </Menu.Target>
        <MenuItems
          service={service}
          onPick={(picked) => {
            if (picked === Action.ADD_PAYMENT) {
              onAddPayment()
            } else {
              setAction(picked)
            }
          }}
        />
      </Menu>
      {action === null ? null : (
        <ActionDialog
          action={action}
          service={service}
          today={today}
          nav={nav}
          onClose={() => {
            setAction(null)
          }}
        />
      )}
    </>
  )
}
