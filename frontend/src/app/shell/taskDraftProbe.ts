import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

function taskPanel(outlet: HTMLElement | null): HTMLElement | null {
  if (outlet === null) {
    return null
  }
  const layout = outlet.closest<HTMLElement>('[data-editor-open="true"]')
  if (layout === null) {
    return null
  }
  return (
    Array.from(layout.children).find(
      (child): child is HTMLElement => child instanceof HTMLElement && !child.contains(outlet),
    ) ?? null
  )
}

function controlState(element: HTMLInputElement | HTMLTextAreaElement): string {
  const checked = element instanceof HTMLInputElement ? element.checked : false
  return [element.value, checked ? '1' : '0', element.getAttribute('aria-label') ?? ''].join('|')
}

function propertyState(element: HTMLElement): string {
  return [
    element.dataset.property ?? '',
    element.dataset.set ?? '',
    element.dataset.priority ?? '',
    element.getAttribute('aria-label') ?? '',
    element.textContent,
  ].join('|')
}

/**
 * TaskCreateEditor does not forward TaskEditor's onDirtyChange, so the shell
 * compares the rendered task panel controls and property summaries instead.
 * The routed Outlet is deliberately excluded from the snapshot.
 */
export function taskDraftSnapshot(outlet: HTMLElement | null): string | null {
  const panel = taskPanel(outlet)
  if (panel === null) {
    return null
  }
  const controls = Array.from(
    panel.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea'),
  ).map(controlState)
  const properties = Array.from(panel.querySelectorAll<HTMLElement>('[data-property]')).map(
    propertyState,
  )
  return [...controls, ...properties].join('\n')
}

export function taskDraftChanged(outlet: HTMLElement | null, baseline: string | null): boolean {
  if (baseline === null) {
    return false
  }
  const current = taskDraftSnapshot(outlet)
  return current !== null && current !== baseline
}

export function useTaskDraftProbe(
  active: boolean,
  setProbe: (probe: () => boolean) => void,
): RefObject<HTMLDivElement | null> {
  const outletRef = useRef<HTMLDivElement | null>(null)
  const baselineRef = useRef<string | null>(null)
  useEffect(() => {
    baselineRef.current = active ? taskDraftSnapshot(outletRef.current) : null
  }, [active])
  useEffect(() => {
    setProbe(() => taskDraftChanged(outletRef.current, baselineRef.current))
  }, [setProbe])
  return outletRef
}
