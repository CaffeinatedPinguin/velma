import { vi } from 'vitest'

// The ESLint API tests load the whole typescript-eslint project on first use;
// the cold start exceeds the 5 s default on a loaded worker.
vi.setConfig({ testTimeout: 15_000 })

class ResizeObserverStub {
  observe(): void {
    return undefined
  }

  unobserve(): void {
    return undefined
  }

  disconnect(): void {
    return undefined
  }
}

if (typeof window !== 'undefined') {
  window.matchMedia = (query: string): MediaQueryList => {
    const mediaQueryList = {
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }
    return mediaQueryList as unknown as MediaQueryList
  }
}

globalThis.ResizeObserver = ResizeObserverStub
