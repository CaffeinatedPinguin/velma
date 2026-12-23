import { HeaderSlot } from '../../../shared/ui'
import { Alert, Button, Stack, Text, Title } from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import type { UseQueryResult } from '@tanstack/react-query'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import type { TagResponse } from '../../../shared/api/generated/types'
import { useTags } from '../api/tags.queries'
import { MOBILE_QUERY, TagsStatus } from '../model'
import styles from '../tags.module.css'
import { TagCatalog } from './TagCatalog'
import { TagDeleteDialog } from './TagDeleteDialog'
import { TagEditor } from './editor/TagEditor'

const NEW_TAG = 'new'

type EditingTag = TagResponse | typeof NEW_TAG | null

function statusOf(query: UseQueryResult<TagResponse[]>): TagsStatus {
  // A failed refresh keeps the rows that were already loaded: the error state
  // belongs only to a catalog that has never arrived.
  if (query.isError && query.data === undefined) {
    return TagsStatus.ERROR
  }

  if (query.isPending) {
    return TagsStatus.LOADING
  }

  return TagsStatus.READY
}

interface TagsScreenModel {
  readonly tags: UseQueryResult<TagResponse[]>
  readonly status: TagsStatus
  readonly isPhone: boolean
  readonly editing: EditingTag
  readonly deleting: TagResponse | null
  readonly notice: string | null
  readonly openNew: () => void
  readonly openRename: (tag: TagResponse) => void
  readonly setDeleting: (tag: TagResponse | null) => void
  readonly closeEditor: () => void
  readonly handleMissing: () => void
}

function useTagsScreen(): TagsScreenModel {
  const { t } = useTranslation()
  const tags = useTags()
  const isPhone = useMediaQuery(MOBILE_QUERY, false, { getInitialValueInEffect: false })
  const [editing, setEditing] = useState<EditingTag>(null)
  const [deleting, setDeleting] = useState<TagResponse | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  return {
    tags,
    status: statusOf(tags),
    isPhone,
    editing,
    deleting,
    notice,
    openNew: () => {
      setNotice(null)
      setEditing(NEW_TAG)
    },
    openRename: (tag) => {
      setNotice(null)
      setEditing(tag)
    },
    setDeleting,
    closeEditor: () => {
      setEditing(null)
    },
    handleMissing: () => {
      setNotice(t('tags.error.tag_not_found'))
      setEditing(null)
      setDeleting(null)
    },
  }
}

interface TagsPageHeaderProps {
  readonly notice: string | null
  readonly onCreate: () => void
}

function TagsPageHeader({ notice, onCreate }: TagsPageHeaderProps): ReactElement {
  const { t } = useTranslation()

  return (
    <>
      <div className={`app-page-header ${styles.header ?? ''}`}>
        <Title order={1}>{t('tags.heading')}</Title>
        <Button onClick={onCreate}>{t('tags.newTag')}</Button>
        <HeaderSlot />
      </div>
      <Text className={styles.subtitle}>{t('tags.subtitle')}</Text>
      {notice === null ? null : <Alert color="red">{notice}</Alert>}
    </>
  )
}

function TagsDialogs({ model }: { readonly model: TagsScreenModel }): ReactElement {
  const catalog = model.tags.data ?? []

  return (
    <>
      {model.editing === null ? null : (
        <TagEditor
          key={model.editing === NEW_TAG ? NEW_TAG : model.editing.id}
          tag={model.editing === NEW_TAG ? null : model.editing}
          tags={catalog}
          onClose={model.closeEditor}
          onMissing={model.handleMissing}
          onDeleteRequest={model.setDeleting}
        />
      )}
      {model.deleting === null ? null : (
        <TagDeleteDialog
          tag={model.deleting}
          onClose={() => {
            model.setDeleting(null)
          }}
          onDeleted={() => {
            model.setDeleting(null)
            model.closeEditor()
          }}
          onMissing={model.handleMissing}
        />
      )}
    </>
  )
}

export function TagsScreen(): ReactElement {
  const model = useTagsScreen()

  return (
    <Stack gap="md">
      <TagsPageHeader notice={model.notice} onCreate={model.openNew} />
      <TagCatalog
        status={model.status}
        tags={model.tags.data ?? []}
        isPhone={model.isPhone}
        onRetry={() => {
          void model.tags.refetch()
        }}
        actions={{ onRename: model.openRename, onDelete: model.setDeleting }}
      />
      <TagsDialogs model={model} />
    </Stack>
  )
}
