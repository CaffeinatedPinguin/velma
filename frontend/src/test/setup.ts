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

// jsdom has no layout, so it does not implement scrolling; Mantine calls this
// after a dropdown selection and would otherwise fail asynchronously.
if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = () => undefined
}
