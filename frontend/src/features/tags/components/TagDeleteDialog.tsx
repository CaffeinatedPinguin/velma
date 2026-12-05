import { Alert, Button, Stack, Text } from '@mantine/core'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { isNotFoundException } from '../../../shared/api'
import type { TagResponse } from '../../../shared/api/generated/types'
import { AppDialog } from '../../../shared/ui'
import { useDeleteTag } from '../api/tags.queries'
import styles from '../tags.module.css'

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
      <div className={styles.footer}>
        <Button variant="default" onClick={onCancel}>
          {t('tags.cancel')}
        </Button>
        <Button color="red" loading={loading} onClick={onConfirm}>
          {t('tags.deleteTag')}
        </Button>
      </div>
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
    <AppDialog title={t('tags.deleteTitle', { name: tag.name })} onClose={onClose}>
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
