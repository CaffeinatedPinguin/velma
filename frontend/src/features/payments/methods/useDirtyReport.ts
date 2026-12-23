import { useEffect, useRef } from 'react'

/** Tells the screen whether the draft of the open form is changed, and clears it on unmount. */
export function useDirtyReport(dirty: boolean, onDirtyChange: (dirty: boolean) => void): void {
  const report = useRef(onDirtyChange)
  useEffect(() => {
    report.current = onDirtyChange
  }, [onDirtyChange])
  useEffect(() => {
    report.current(dirty)
  }, [dirty])
  useEffect(
    () => () => {
      report.current(false)
    },
    [],
  )
}
