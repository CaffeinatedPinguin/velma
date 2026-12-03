import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '../../test/providers'
import { ChoiceSegmentedControl } from './ChoiceSegmentedControl'
import { TOUCH_TARGET_REM } from './tokens'

afterEach(cleanup)

describe('ChoiceSegmentedControl', () => {
  it('keeps the clickable label of every segment at the touch target height', () => {
    renderWithProviders(
      <ChoiceSegmentedControl
        label="Motyw"
        value="auto"
        options={[
          { value: 'auto', label: 'Auto' },
          { value: 'dark', label: 'Ciemny' },
        ]}
        onChange={vi.fn()}
      />,
    )

    const label = screen.getByText('Auto').closest('label')
    if (!(label instanceof HTMLElement)) {
      throw new Error('The segment text is not inside a label')
    }
    expect(label.style.minHeight).toBe(TOUCH_TARGET_REM)
  })
})
