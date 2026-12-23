import { Alert, Button, Title } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import { IconArrowLeft, IconPencil, IconPlus, IconX } from '@tabler/icons-react'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PaymentMethodResponse } from '../../../shared/api/generated/types'
import {
  DiscardChangesDialog,
  inspectorStyles,
  MOBILE_QUERY,
  TooltipActionIcon,
  TOUCH_TARGET_REM,
  useOpenFocus,
} from '../../../shared/ui'
import { MethodDeleteDialog } from './MethodDeleteDialog'
import { MethodFields } from './MethodFields'
import { SaveFailure, useMethodEditor } from './useMethodEditor'
import type { MethodEditorModel } from './useMethodEditor'
import { useDirtyReport } from './useDirtyReport'
import styles from './methods.module.css'

const ICON_SIZE = '1rem'
const TITLE_ORDER = 3

interface MethodEditorProps {
  /** Null while a new method is being written. */
  readonly method: PaymentMethodResponse | null
  readonly onClose: () => void
  readonly onDirtyChange: (dirty: boolean) => void
}

interface HeaderProps {
  readonly title: string
  readonly create: boolean
  readonly onClose: () => void
}

function PhoneHeader({ title, onClose }: HeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={inspectorStyles.phoneHeader}>
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        size={TOUCH_TARGET_REM}
        label={t('payments.methods.editor.close')}
        onClick={onClose}
      >
        <IconArrowLeft size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
      <span className={inspectorStyles.phoneTitle}>{title}</span>
      <span />
    </div>
  )
}

function DesktopHeader({ title, create, onClose }: HeaderProps): ReactElement {
  const { t } = useTranslation()
  const KindIcon = create ? IconPlus : IconPencil
  return (
    <div className={inspectorStyles.header}>
      <span className={inspectorStyles.headerIcon} title={title}>
        <KindIcon size={ICON_SIZE} aria-hidden />
      </span>
      <Title order={TITLE_ORDER} className={inspectorStyles.headerTitle}>
        {title}
      </Title>
      <div className={inspectorStyles.headerMeta} />
      <TooltipActionIcon
        variant="subtle"
        color="gray"
        label={t('payments.methods.editor.close')}
        onClick={onClose}
      >
        <IconX size={ICON_SIZE} aria-hidden />
      </TooltipActionIcon>
    </div>
  )
}

const FAILURE_TEXTS: Readonly<Record<SaveFailure, readonly [string, string] | null>> = {
  [SaveFailure.NONE]: null,
  [SaveFailure.IN_USE]: ['inUseTitle', 'inUseText'],
  [SaveFailure.MISSING]: ['missingTitle', 'missingText'],
  [SaveFailure.FAILED]: ['title', 'text'],
}

function SaveFailureAlert({ failure }: { readonly failure: SaveFailure }): ReactElement | null {
  const { t } = useTranslation()
  const keys = FAILURE_TEXTS[failure]
  if (keys === null) {
    return null
  }
  return (
    <div className={inspectorStyles.errors}>
      <Alert color="red" role="alert" title={t(`payments.methods.saveError.${keys[0]}`)}>
        {t(`payments.methods.saveError.${keys[1]}`)}
      </Alert>
    </div>
  )
}

interface FooterProps {
  readonly model: MethodEditorModel
  readonly method: PaymentMethodResponse | null
  readonly onCancel: () => void
  readonly onDelete: () => void
}

function canDelete(method: PaymentMethodResponse | null): method is PaymentMethodResponse {
  return method !== null && !method.retired
}

function EditorFooter({ model, method, onCancel, onDelete }: FooterProps): ReactElement {
  const { t } = useTranslation()
  const clean = method !== null && !model.dirty
  return (
    <div className={inspectorStyles.footer}>
      {canDelete(method) ? (
        <Button variant="subtle" color="red" visibleFrom="sm" onClick={onDelete}>
          {t('payments.methods.delete.button')}
        </Button>
      ) : null}
      <div className={inspectorStyles.footerActions}>
        <Button variant="default" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" loading={model.pending} disabled={clean || model.pending}>
          {t(model.pending ? 'payments.methods.editor.saving' : 'payments.methods.editor.save')}
        </Button>
      </div>
    </div>
  )
}

interface DialogState {
  readonly discarding: boolean
  readonly deleting: boolean
  readonly requestClose: () => void
  readonly stopDiscarding: () => void
  readonly startDeleting: () => void
  readonly stopDeleting: () => void
}

/** A changed draft asks before it is dropped; a clean one closes at once. */
function useEditorDialogs(dirty: boolean, onClose: () => void): DialogState {
  const [discarding, setDiscarding] = useState(false)
  const [deleting, setDeleting] = useState(false)
  return {
    discarding,
    deleting,
    requestClose: () => {
      if (dirty) {
        setDiscarding(true)
        return
      }
      onClose()
    },
    stopDiscarding: () => {
      setDiscarding(false)
    },
    startDeleting: () => {
      setDeleting(true)
    },
    stopDeleting: () => {
      setDeleting(false)
    },
  }
}

interface BodyProps {
  readonly model: MethodEditorModel
  readonly method: PaymentMethodResponse | null
  readonly dialogs: DialogState
}

function EditorBody({ model, method, dialogs }: BodyProps): ReactElement {
  const { t } = useTranslation()
  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    model.submit()
  }
  return (
    <form className={inspectorStyles.body} onSubmit={submit} noValidate>
      <div className={inspectorStyles.scroll}>
        <MethodFields model={model} />
        {canDelete(method) ? (
          <Button
            variant="subtle"
            color="red"
            hiddenFrom="sm"
            className={styles.phoneDelete}
            onClick={dialogs.startDeleting}
          >
            {t('payments.methods.delete.button')}
          </Button>
        ) : null}
      </div>
      <SaveFailureAlert failure={model.failure} />
      <EditorFooter
        model={model}
        method={method}
        onCancel={dialogs.requestClose}
        onDelete={dialogs.startDeleting}
      />
    </form>
  )
}

/**
 * The method form in the inspector (desktop) or on the whole screen (phone): a
 * new and an existing method share it.
 */
export function MethodEditor({ method, onClose, onDirtyChange }: MethodEditorProps): ReactElement {
  const { t } = useTranslation()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const model = useMethodEditor({ method, onSaved: onClose })
  const dialogs = useEditorDialogs(model.dirty, onClose)
  const section = useOpenFocus()
  useDirtyReport(model.dirty, onDirtyChange)
  const create = method === null
  const title = t(create ? 'payments.methods.editor.newTitle' : 'payments.methods.editor.editTitle')
  const Header = isPhone ? PhoneHeader : DesktopHeader
  return (
    <section ref={section} tabIndex={-1} className={inspectorStyles.editor} aria-label={title}>
      <Header title={title} create={create} onClose={dialogs.requestClose} />
      <EditorBody model={model} method={method} dialogs={dialogs} />
      {dialogs.discarding ? (
        <DiscardChangesDialog onCancel={dialogs.stopDiscarding} onDiscard={onClose} />
      ) : null}
      {dialogs.deleting && method !== null ? (
        <MethodDeleteDialog
          methodId={method.id}
          name={method.name}
          onClose={dialogs.stopDeleting}
          onDeleted={onClose}
        />
      ) : null}
    </section>
  )
}
