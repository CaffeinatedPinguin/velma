import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { ChoiceSegmentedControl } from '../../../shared/ui'
import { NotesArchiveView } from '../model'
import styles from '../notes.module.css'

interface NotesHeaderProps {
  readonly title: string
  readonly count: number
  readonly archiveView: NotesArchiveView
  readonly onArchiveChange: (value: NotesArchiveView) => void
}

export function NotesHeader({
  title,
  count,
  archiveView,
  onArchiveChange,
}: NotesHeaderProps): ReactElement {
  const { t } = useTranslation()
  return (
    <div className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      <span className={styles.count}>{t('notes.list.count', { count })}</span>
      <div className={styles.headerControl}>
        <ChoiceSegmentedControl<NotesArchiveView>
          label={t('notes.archive.label')}
          value={archiveView}
          options={[
            { value: NotesArchiveView.ACTIVE, label: t('notes.archive.active') },
            { value: NotesArchiveView.ARCHIVED, label: t('notes.archive.archived') },
          ]}
          onChange={onArchiveChange}
        />
      </div>
    </div>
  )
}
