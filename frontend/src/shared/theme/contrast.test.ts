import { describe, expect, it } from 'vitest'
import { appTokens } from './tokens'
import type { TokenMap } from './tokens/types'

const SCHEMES = ['light', 'dark'] as const

/**
 * [text token, background token, minimum ratio, schemes]. A missing schemes
 * entry means both. Backgrounds may use color-mix; the test resolves them to a
 * plain colour before comparing.
 */
const PAIRS = [
  ['--app-color-text-heading', '--app-color-surface', 4.5, null],
  ['--app-color-text-body', '--app-color-page', 4.5, null],
  ['--app-color-text-muted', '--app-color-surface', 4.5, null],
  ['--app-color-text-muted', '--app-color-surface-sidebar', 4.5, null],
  ['--app-color-accent-text', '--app-color-surface', 4.5, null],
  ['--app-color-on-primary', '--app-color-primary', 4.5, null],
  ['--app-color-on-primary', '--app-color-primary-hover', 4.5, null],
  ['--app-color-on-danger', '--app-color-danger', 4.5, null],
  ['--app-color-border-default', '--app-color-surface', 3, null],
  ['--app-color-danger', '--app-color-danger-bg', 4.5, null],
  ['--app-color-danger', '--app-color-surface', 4.5, ['dark']],
  ['--app-color-warning-text', '--app-color-warning-bg', 4.5, null],
  ['--app-color-tag-orange', '--app-color-surface', 3, ['light']],
  ['--app-color-tag-violet', '--app-color-surface', 3, ['dark']],
  ['--app-color-on-tag', '--app-color-tag-orange', 3, ['light']],
  ['--app-color-on-tag', '--app-color-tag-violet', 3, ['dark']],
] as const

const CASES = PAIRS.flatMap(([foreground, background, minimum, only]) =>
  (only ?? SCHEMES).map((scheme) => ({ scheme, foreground, background, minimum })),
)

const HEX = /^#[0-9a-f]{6}$/i
const VARIABLE = /^var\((--[a-z0-9-]+)\)$/i
const MIX = /^color-mix\(in srgb,\s*(#[0-9a-f]{6})\s+(\d+)%,\s*(.+)\)$/i

function channels(colour: string): readonly [number, number, number] {
  if (!HEX.test(colour)) {
    throw new Error(`Unsupported colour: ${colour}`)
  }

  const value = Number.parseInt(colour.slice(1), 16)

  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff]
}

function toHex(rgb: readonly [number, number, number]): string {
  return `#${rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
}

function mixColours(first: string, second: string, percent: number): string {
  const weight = percent / 100
  const [firstRed, firstGreen, firstBlue] = channels(first)
  const [secondRed, secondGreen, secondBlue] = channels(second)
  const blend = (firstChannel: number, secondChannel: number): number =>
    Math.round(firstChannel * weight + secondChannel * (1 - weight))

  return toHex([
    blend(firstRed, secondRed),
    blend(firstGreen, secondGreen),
    blend(firstBlue, secondBlue),
  ])
}

function resolve(value: string, tokens: TokenMap): string {
  const colour = value.trim()
  const name = VARIABLE.exec(colour)?.[1]

  if (name !== undefined) {
    return resolve(token(tokens, name as `--${string}`), tokens)
  }

  const mix = MIX.exec(colour)

  if (mix !== null) {
    const [, first, percent, second] = mix

    if (first !== undefined && percent !== undefined && second !== undefined) {
      return mixColours(first, resolve(second, tokens), Number(percent))
    }
  }

  if (HEX.test(colour)) {
    return colour
  }

  throw new Error(`Unsupported colour: ${value}`)
}

function luminance(colour: string): number {
  const [red = 0, green = 0, blue = 0] = channels(colour).map((channel) => {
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
      const ratio = contrastRatio(
        resolve(token(tokens, foreground), tokens),
        resolve(token(tokens, background), tokens),
      )

      return ratio < minimum
        ? [`${scheme} ${foreground} on ${background}: ${ratio.toFixed(2)} < ${minimum.toFixed(1)}`]
        : []
    })

    expect(failures).toEqual([])
  })
})
