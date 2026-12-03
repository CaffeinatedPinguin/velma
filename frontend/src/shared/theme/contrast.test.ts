import { describe, expect, it } from 'vitest'
import { appTokens } from './tokens'
import type { TokenMap } from './tokens/types'

const SCHEMES = ['light', 'dark'] as const

/**
 * [text token, background token, minimum ratio, schemes]. A missing schemes
 * entry means both; the last column marks solid pairs only, because the dark
 * danger backgrounds use color-mix and cannot be compared as a plain colour.
 */
const PAIRS = [
  ['--app-color-text-heading', '--app-color-surface', 4.5, null],
  ['--app-color-text-body', '--app-color-page', 4.5, null],
  ['--app-color-text-muted', '--app-color-surface', 4.5, null],
  ['--app-color-text-muted', '--app-color-surface-sidebar', 4.5, null],
  ['--app-color-accent-text', '--app-color-surface', 4.5, null],
  ['--app-color-on-primary', '--app-color-primary', 4.5, null],
  ['--app-color-border-default', '--app-color-surface', 3, null],
  ['--app-color-danger', '--app-color-danger-bg', 4.5, ['light']],
  ['--app-color-danger', '--app-color-surface', 4.5, ['dark']],
] as const

const CASES = PAIRS.flatMap(([foreground, background, minimum, only]) =>
  (only ?? SCHEMES).map((scheme) => ({ scheme, foreground, background, minimum })),
)

const HEX = /^#[0-9a-f]{6}$/i

function luminance(hex: string): number {
  if (!HEX.test(hex)) {
    throw new Error(`Unsupported colour: ${hex}`)
  }
  const value = Number.parseInt(hex.slice(1), 16)
  const channels = [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff] as const
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => {
    const normalized = channel / 255
    return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrastRatio(first: string, second: string): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  if (lighter === undefined || darker === undefined) {
    throw new Error('missing luminance')
  }
  return (lighter + 0.05) / (darker + 0.05)
}

function token(tokens: TokenMap, name: `--${string}`): string {
  const value = tokens[name]
  if (value === undefined) {
    throw new Error(`Missing token: ${name}`)
  }
  return value
}

describe('theme contrast', () => {
  it('every text and control pair meets WCAG AA in light and dark', () => {
    const failures = CASES.flatMap(({ scheme, foreground, background, minimum }) => {
      const tokens = { ...appTokens.shared, ...appTokens[scheme] }
      const ratio = contrastRatio(token(tokens, foreground), token(tokens, background))
      return ratio < minimum
        ? [`${scheme} ${foreground} on ${background}: ${ratio.toFixed(2)} < ${minimum.toFixed(1)}`]
        : []
    })
    expect(failures).toEqual([])
  })
})
