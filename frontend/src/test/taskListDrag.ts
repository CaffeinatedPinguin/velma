import { fireEvent, screen } from '@testing-library/react'

// jsdom reports every rect as zero; dnd-kit's keyboard coordinates need distinct
// row tops, so the test gives each row a fixed place before a drag starts.
const ROW_HEIGHT = 40
const ROW_WIDTH = 320

export const DragKey = {
  UP: 'ArrowUp',
  DOWN: 'ArrowDown',
  DROP: 'Space',
  CANCEL: 'Escape',
} as const

export type DragKey = (typeof DragKey)[keyof typeof DragKey]

function rectAt(index: number): DOMRect {
  const top = index * ROW_HEIGHT

  return {
    x: 0,
    y: top,
    top,
    bottom: top + ROW_HEIGHT,
    left: 0,
    right: ROW_WIDTH,
    width: ROW_WIDTH,
    height: ROW_HEIGHT,
    toJSON: () => ({}),
  }
}

export function stubRowRects(): void {
  screen.getAllByRole('listitem').forEach((row, index) => {
    Object.defineProperty(row, 'getBoundingClientRect', {
      configurable: true,
      value: () => rectAt(index),
    })
  })
}

/** The keyboard sensor attaches its document listener on the next tick. */
export async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

/** Activates a row handle with the keyboard sensor (Space is dnd-kit's start key). */
export async function startKeyboardDrag(handleName: string): Promise<void> {
  fireEvent.keyDown(screen.getByRole('button', { name: handleName }), { code: DragKey.DROP })
  await settle()
}

export async function pressDragKey(code: DragKey): Promise<void> {
  fireEvent.keyDown(document, { code })
  await settle()
}
