import type { ReactElement } from 'react'
import { DueDatePanel } from './date/DueDatePanel'
import { DuePanelCard, DuePanelDrawer } from './DuePanelShell'
import { DueTimePanel } from './time/DueTimePanel'
import { PanelKind } from './useDuePanel'
import type { DuePanelModel } from './useDuePanel'

interface DuePanelProps {
  readonly panels: DuePanelModel
  readonly today: string
  readonly locale: string
  readonly isPhone: boolean
}

function panelContent(panels: DuePanelModel, today: string, locale: string): ReactElement | null {
  if (panels.open === PanelKind.DATE) {
    return (
      <DueDatePanel
        panel={panels.date}
        today={today}
        locale={locale}
        onCancel={panels.close}
        onApply={panels.applyDate}
      />
    )
  }

  if (panels.open === PanelKind.TIME) {
    return <DueTimePanel panel={panels.time} onCancel={panels.close} onApply={panels.applyTime} />
  }

  return null
}

/**
 * The nested panel host: it picks the open panel's content and heading and
 * frames it as a desktop card or a phone bottom sheet.
 */
export function DuePanel(props: DuePanelProps): ReactElement | null {
  const { panels } = props
  const content = panelContent(panels, props.today, props.locale)

  if (panels.open === null || content === null) {
    return null
  }

  const heading = panels.open === PanelKind.DATE ? panels.date.heading : panels.time.heading

  if (props.isPhone) {
    return (
      <DuePanelDrawer title={heading.title} subtitle={heading.subtitle} onClose={panels.close}>
        {content}
      </DuePanelDrawer>
    )
  }

  return (
    <DuePanelCard title={heading.title} subtitle={heading.subtitle}>
      {content}
    </DuePanelCard>
  )
}
