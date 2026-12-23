import { Alert, Button, Stack, Text } from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import type { TagResponse } from '../../../shared/api/generated/types'
import { AppDialog, DialogFooter } from '../../../shared/ui'
import { useDeleteTag } from '../api/tags.queries'

interface TagDeleteBodyProps {
  readonly tag: TagResponse
  readonly error: string | null
  readonly loading: boolean
  readonly onCancel: () => void
  readonly onConfirm: () => void
}

function TagDeleteBody({
  tag,
  error,
  loading,
  onCancel,
  onConfirm,
}: TagDeleteBodyProps): ReactElement {
  const { t } = useTranslation()

  return (
    <Stack gap="md">
      <Text size="sm">{t('tags.deleteText', { count: tag.usageCount })}</Text>
      {error === null ? null : <Alert color="red">{error}</Alert>}
      <DialogFooter>
        <Button variant="default" onClick={onCancel}>
          {t('tags.cancel')}
        </Button>
        <Button color="red" loading={loading} onClick={onConfirm}>
          {t('tags.deleteTag')}
        </Button>
      </DialogFooter>
    </Stack>
  )
}

interface TagDeleteDialogProps {
  readonly tag: TagResponse
  readonly onClose: () => void
  readonly onDeleted: () => void
  readonly onMissing: () => void
}

export function TagDeleteDialog({
  tag,
  onClose,
  onDeleted,
  onMissing,
}: TagDeleteDialogProps): ReactElement {
  const { t } = useTranslation()
  const [error, setError] = useState<string | null>(null)
  const deleteTag = useDeleteTag()

  const confirm = (): void => {
    setError(null)
    deleteTag.mutate(tag.id, {
      onSuccess: onDeleted,
      onError: (failure) => {
        if (isNotFoundException(failure)) {
          onMissing()

          return
        }

        setError(t('tags.deleteError'))
      },
    })
  }

  return (
    <AppDialog title={t('tags.deleteTitle', { name: tag.name })} onClose={onClose} icon={IconTrash}>
      <TagDeleteBody
        tag={tag}
        error={error}
        loading={deleteTag.isPending}
        onCancel={onClose}
        onConfirm={confirm}
      />
    </AppDialog>
  )
}
