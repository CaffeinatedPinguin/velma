import { Button, Stack } from '@mantine/core'
import { IconCash } from '@tabler/icons-react'
import type { ReactElement, SyntheticEvent } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AppDialog, DialogFooter, DiscardChangesDialog } from '../../../shared/ui'
import { SettleFailureAlert } from './FailureAlert'
import { SettleFields } from './SettleFields'
import type { PaymentOccurrence } from './state'
import { useSettleForm } from './useSettleForm'

interface SettleDialogProps {
  readonly occurrence: PaymentOccurrence
  readonly timeZone: string
  readonly onClose: () => void
  /** The payment was settled; the dialog is done. */
  readonly onSettled: (occurrence: PaymentOccurrence) => void
  /** Somebody settled it first: the occurrence was reloaded, the dialog is done. */
  readonly onAlreadySettled: () => void
}

/** "Rozlicz": the settle fields in a dialog (a sheet on a phone). A changed draft asks once before it is dropped. */
export function SettleDialog(props: SettleDialogProps): ReactElement {
  const { t } = useTranslation()
  const [discarding, setDiscarding] = useState(false)
  const model = useSettleForm({
    occurrence: props.occurrence,
    timeZone: props.timeZone,
    onSettled: props.onSettled,
    onAlreadySettled: props.onAlreadySettled,
  })
  const requestClose = (): void => {
    if (model.dirty) {
      setDiscarding(true)
      return
    }
    props.onClose()
  }
  const submit = (event: SyntheticEvent): void => {
    event.preventDefault()
    model.submit()
  }
  return (
    <>
      <AppDialog
        title={t('payments.occurrences.settle.title', { title: props.occurrence.title })}
        onClose={requestClose}
        icon={IconCash}
      >
        <form onSubmit={submit} noValidate>
          <Stack gap="md">
            <SettleFields model={model} />
            {model.failure === null ? null : <SettleFailureAlert failure={model.failure} />}
            <DialogFooter>
              <Button variant="default" onClick={requestClose}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={model.pending} disabled={model.pending}>
                {t('payments.occurrences.settle.submit')}
              </Button>
            </DialogFooter>
          </Stack>
        </form>
      </AppDialog>
      {discarding ? (
        <DiscardChangesDialog
          onCancel={() => {
            setDiscarding(false)
          }}
          onDiscard={props.onClose}
        />
      ) : null}
    </>
  )
}
