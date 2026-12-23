import { Group } from '@mantine/core'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl, PageHeader, SearchLink } from '../../../shared/ui'
import { NotesArchiveView, NoteScopeKind } from '../model'
import type { NoteScope } from '../model'

interface NotesHeaderProps {
  readonly title: string
  readonly count: number | null
  readonly scope: NoteScope
  readonly phone: boolean
  readonly archiveView: NotesArchiveView
  readonly onArchiveChange: (value: NotesArchiveView) => void
}

function searchParams(scope: NoteScope): { listId?: string; inbox?: '1' } {
  if (scope.kind === NoteScopeKind.LIST) {
    return { listId: scope.listId }
  }

  return scope.kind === NoteScopeKind.INBOX ? { inbox: '1' } : {}
}

export function NotesHeader({
  title,
  count,
  scope,
  phone,
  archiveView,
  onArchiveChange,
}: NotesHeaderProps): ReactElement {
  const { t } = useTranslation()

  return (
    <PageHeader
      title={title}
      meta={count === null ? null : t('notes.list.count', { count })}
      action={
        <Group gap="xs" wrap="nowrap">
          <ChoiceSegmentedControl<NotesArchiveView>
            label={t('notes.archive.label')}
            value={archiveView}
            options={[
              { value: NotesArchiveView.ACTIVE, label: t('notes.archive.active') },
              { value: NotesArchiveView.ARCHIVED, label: t('notes.archive.archived') },
            ]}
            onChange={onArchiveChange}
          />
          {phone ? (
            <SearchLink label={t('notes.header.search')} search={searchParams(scope)} />
          ) : null}
        </Group>
      }
    />
  )
}
