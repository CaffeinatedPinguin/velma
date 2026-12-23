import { createContext, useContext } from 'react'
import type { ReactElement, ReactNode } from 'react'
import styles from './page.module.css'

// The shell puts an app-wide control into the title line of every page on the
// phone, where the page header is the top bar. Shared code cannot know it.
const HeaderSlotContext = createContext<ReactNode>(null)

export function HeaderSlotProvider({
  value,
  children,
}: {
  readonly value: ReactNode
  readonly children: ReactNode
}): ReactElement {
  return <HeaderSlotContext value={value}>{children}</HeaderSlotContext>
}

export function HeaderSlot(): ReactElement | null {
  const content = useContext(HeaderSlotContext)

  return content === null ? null : <span className={styles.headerSlot}>{content}</span>
}
