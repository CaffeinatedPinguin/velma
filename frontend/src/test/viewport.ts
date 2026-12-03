// jsdom has no layout: tests choose a viewport and the helper answers the same
// window.matchMedia queries the shell asks about (max-width/min-width in em).
export const DESKTOP_WIDTH = 1440
export const PHONE_WIDTH = 390

const ROOT_FONT_SIZE = 16
const MAX_WIDTH = /\(max-width:\s*([\d.]+)em\)/
const MIN_WIDTH = /\(min-width:\s*([\d.]+)em\)/

function matches(query: string, width: number): boolean {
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

function mediaQueryList(query: string, width: number): MediaQueryList {
  const list: Record<string, unknown> = {
    matches: matches(query, width),
    media: query,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }
  return list as unknown as MediaQueryList
}

export function viewport(width: number): void {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  })
  window.matchMedia = (query: string): MediaQueryList => mediaQueryList(query, width)
}
