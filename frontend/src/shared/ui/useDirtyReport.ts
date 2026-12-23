import { useEffect, useRef } from 'react'

/**
 * Tells the host of an editor whether its draft is changed, so the host can ask
 * before it switches to another record; reports clean again when the editor unmounts.
 */
export function useDirtyReport(
  dirty: boolean,
  onDirtyChange: ((dirty: boolean) => void) | undefined,
): void {
  const report = useRef(onDirtyChange)

  useEffect(() => {
    report.current = onDirtyChange
  }, [onDirtyChange])
  useEffect(() => {
    report.current?.(dirty)
  }, [dirty])
  useEffect(
    () => () => {
      report.current?.(false)
    },
    [],
  )
}
