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

type DialogProps = Omit<MenuProps, 'onAddPayment'> & { readonly onClose: () => void }

function RenewAction({ service, today, nav, onClose }: DialogProps): ReactElement {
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
}

function DeleteAction({ service, nav, onClose }: DialogProps): ReactElement {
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

function ActionDialog(props: DialogProps & { readonly action: Action }): ReactElement | null {
  const { service, today, onClose } = props

  switch (props.action) {
    case Action.ADD_PAYMENT:
      return null
    case Action.RENEW:
      return <RenewAction {...props} />
    case Action.CANCEL_RENEWAL:
      return (
        <EndDateDialog
          service={service}
          kind={EndDialogKind.CANCEL_RENEWAL}
          today={today}
          onClose={onClose}
        />
      )
    case Action.END:
      return (
        <EndDateDialog service={service} kind={EndDialogKind.END} today={today} onClose={onClose} />
      )
    case Action.DELETE:
      return <DeleteAction {...props} />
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
