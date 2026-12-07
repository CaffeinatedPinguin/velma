import { UnstyledButton } from '@mantine/core'
import type { ReactElement } from 'react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { KanbanCardContent } from './KanbanCardContent'
import type { BoardColumn } from './model'
import styles from './kanban.module.css'

interface KanbanPhoneProps {
  readonly columns: readonly BoardColumn[]
  readonly tagNames: ReadonlyMap<string, string>
  readonly today: string
}

/** The phone shows one selected column in read-only form (mockup, spec vl38). */
export function KanbanPhone({ columns, tagNames, today }: KanbanPhoneProps): ReactElement {
  const { t } = useTranslation()
  const [selectedId, setSelectedId] = useState(columns[0]?.id ?? '')
  const selected = columns.find((column) => column.id === selectedId) ?? columns[0]

  const nameOf = (column: BoardColumn): string =>
    column.system ? t('tasks.kanban.noColumn') : column.name

  return (
    <div className={styles.phone}>
      <div className={styles.chips}>
        {columns.map((column) => (
          <UnstyledButton
            key={column.id}
            className={styles.chip}
            aria-pressed={column.id === selected?.id}
            onClick={() => {
              setSelectedId(column.id)
            }}
          >
            {`${nameOf(column)} · ${String(column.cards.length)}`}
          </UnstyledButton>
        ))}
      </div>
      {selected === undefined ? null : (
        <ul className={styles.phoneCards}>
          {selected.cards.length === 0 ? (
            <li className={styles.emptyColumn}>{t('tasks.kanban.emptyColumn')}</li>
          ) : (
            selected.cards.map((card) => (
              <li key={card.id} className={styles.phoneCard}>
                <KanbanCardContent task={card} tagNames={tagNames} today={today} />
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
