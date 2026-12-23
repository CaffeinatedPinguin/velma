import { Menu } from '@mantine/core'
import { IconArrowsSort } from '@tabler/icons-react'
import type { ReactElement } from 'react'
import { useTranslation } from 'react-i18next'
import { NoteFilter, NoteSort } from '../model'
import styles from '../notes.module.css'

interface FilterChipProps {
  readonly label: string
  readonly active: boolean
  readonly onClick: () => void
}

function FilterChip({ label, active, onClick }: FilterChipProps): ReactElement {
  return (
    <button
      type="button"
      className={styles.filterChip}
      data-active={active || undefined}
      aria-pressed={active}
      onClick={onClick}
    >
      {label}
    </button>
  )
}

interface FilterChipsProps {
  readonly filter: NoteFilter
  readonly phone: boolean
  readonly onChange: (value: NoteFilter) => void
}

function FilterChips({ filter, phone, onChange }: FilterChipsProps): ReactElement {
  const { t } = useTranslation()
  const recent = phone ? t('notes.filters.recentPhone') : t('notes.filters.recentDesktop')

  return (
    <>
      <FilterChip
        label={t('notes.filters.all')}
        active={filter === NoteFilter.ALL}
        onClick={() => {
          onChange(NoteFilter.ALL)
        }}
      />
      <FilterChip
        label={t('notes.filters.pinned')}
        active={filter === NoteFilter.PINNED}
        onClick={() => {
          onChange(NoteFilter.PINNED)
        }}
      />
      <FilterChip
        label={recent}
        active={filter === NoteFilter.RECENT}
        onClick={() => {
          onChange(NoteFilter.RECENT)
        }}
      />
    </>
  )
}

interface SortMenuProps {
  readonly sort: NoteSort
  readonly phone: boolean
  readonly onChange: (value: NoteSort) => void
}

function sortLabelKey(sort: NoteSort): string {
  if (sort === NoteSort.CREATED) {
    return 'notes.filters.sort.created'
  }

  if (sort === NoteSort.TITLE) {
    return 'notes.filters.sort.title'
  }

  return 'notes.filters.sort.updated'
}

function SortMenu({ sort, phone, onChange }: SortMenuProps): ReactElement {
  const { t } = useTranslation()
  const label = t('notes.filters.sortButton', { sort: t(sortLabelKey(sort)) })
  const options = [NoteSort.UPDATED, NoteSort.CREATED, NoteSort.TITLE]

  return (
    <Menu withinPortal position="bottom-end">
      <Menu.Target>
        <button
          type="button"
          className={[styles.filterChip, styles.sortControl].join(' ')}
          aria-label={label}
          title={label}
        >
          {phone ? <IconArrowsSort size="1rem" aria-hidden /> : label}
        </button>
      </Menu.Target>
      <Menu.Dropdown>
        {options.map((option) => (
          <Menu.Item
            key={option}
            onClick={() => {
              onChange(option)
            }}
          >
            {t(sortLabelKey(option))}
          </Menu.Item>
        ))}
      </Menu.Dropdown>
    </Menu>
  )
}

interface NotesFiltersProps {
  readonly filter: NoteFilter
  readonly sort: NoteSort
  readonly phone: boolean
  readonly onFilterChange: (value: NoteFilter) => void
  readonly onSortChange: (value: NoteSort) => void
}

export function NotesFilters(props: NotesFiltersProps): ReactElement {
  return (
    <div className={styles.filters}>
      <FilterChips filter={props.filter} phone={props.phone} onChange={props.onFilterChange} />
      <SortMenu sort={props.sort} phone={props.phone} onChange={props.onSortChange} />
    </div>
  )
}
