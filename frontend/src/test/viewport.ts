// jsdom has no layout: tests choose a viewport and the helper answers the same
// window.matchMedia queries the shell asks about (max-width/min-width in em).
// The lists are stable per query so a viewport change can emit the same `change`
// event a real browser sends (Mantine's useMediaQuery listens for it).
export const DESKTOP_WIDTH = 1440
export const PHONE_WIDTH = 390

const ROOT_FONT_SIZE = 16
const MAX_WIDTH = /\(max-width:\s*([\d.]+)em\)/
const MIN_WIDTH = /\(min-width:\s*([\d.]+)em\)/
// The drag decision: a mouse-like pointer has hover and fine targeting (ADR 0008).
const PRECISE_POINTER = /\(hover:\s*hover\).*\(pointer:\s*fine\)/

interface TrackedQuery {
  list: MediaQueryList
  readonly listeners: Set<(event: MediaQueryListEvent) => void>
  matches: boolean
}

let currentWidth = DESKTOP_WIDTH
let precisePointer = false
const trackedQueries = new Map<string, TrackedQuery>()

function matches(query: string, width: number): boolean {
  if (PRECISE_POINTER.test(query)) {
    return precisePointer
  }

  const max = MAX_WIDTH.exec(query)

  if (max !== null) {
    return width / ROOT_FONT_SIZE <= Number(max[1])
  }

  const min = MIN_WIDTH.exec(query)

  if (min !== null) {
    return width / ROOT_FONT_SIZE >= Number(min[1])
  }

  return false
}

function mediaQueryList(query: string): TrackedQuery {
  const existing = trackedQueries.get(query)

  if (existing !== undefined) {
    return existing
  }

  const tracked: TrackedQuery = {
    matches: matches(query, currentWidth),
    listeners: new Set(),
    list: undefined as unknown as MediaQueryList,
  }
  const list: Record<string, unknown> = {
    get matches() {
      return tracked.matches
    },
    media: query,
    onchange: null,
    addEventListener: (type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') {
        tracked.listeners.add(listener)
      }
    },
    removeEventListener: (type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') {
        tracked.listeners.delete(listener)
      }
    },
    addListener: (listener: (event: MediaQueryListEvent) => void) => {
      tracked.listeners.add(listener)
    },
    removeListener: (listener: (event: MediaQueryListEvent) => void) => {
      tracked.listeners.delete(listener)
    },
    dispatchEvent: () => false,
  }

  tracked.list = list as unknown as MediaQueryList
  trackedQueries.set(query, tracked)

  return tracked
}

function notifyChanges(): void {
  for (const [query, tracked] of trackedQueries) {
    const next = matches(query, currentWidth)

    if (tracked.matches === next) {
      continue
    }

    tracked.matches = next
    const event = { matches: next, media: query } as MediaQueryListEvent

    for (const listener of tracked.listeners) {
      listener(event)
    }
  }
}

export function viewport(width: number): void {
  currentWidth = width
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  })
  window.matchMedia = (query: string): MediaQueryList => mediaQueryList(query).list
  notifyChanges()
}

/** Cuts or restores hover and fine targeting for the drag decision. */
export function setPrecisePointer(enabled: boolean): void {
  precisePointer = enabled
  notifyChanges()
}
