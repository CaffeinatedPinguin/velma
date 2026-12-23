import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { useState } from 'react'
import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import i18n from '../../app/i18n'
import { DEFAULT_LANGUAGE } from '../i18n/language'
import { renderWithProviders } from '../../test/providers'
import {
  DataCell,
  DataGroupHeader,
  DataRow,
  DataRowTitle,
  DataTable,
  InspectorTabs,
  RowMarkTone,
} from './index'
import type { DataColumn } from './index'

beforeEach(async () => {
  await i18n.changeLanguage(DEFAULT_LANGUAGE)
})

afterEach(() => {
  cleanup()
})

const COLUMNS: readonly DataColumn[] = [
  { key: 'name', header: 'Nazwa', width: 'minmax(0, 1fr)', keep: true },
  { key: 'method', header: 'Metoda', width: '8rem' },
  { key: 'amount', header: 'Kwota', width: '7rem', align: 'end', keep: true },
]

function Table(): ReactElement {
  return (
    <DataTable label="Usługi" columns={COLUMNS}>
      <DataGroupHeader title="Po terminie · 1 płatn." meta="320,00 zł" tone="danger" />
      <DataRow mark={RowMarkTone.DANGER}>
        <DataCell column="name">Ubezpieczenie</DataCell>
        <DataCell column="method">Przelew</DataCell>
        <DataCell column="amount">320,00 zł</DataCell>
      </DataRow>
      <DataRow>
        <DataCell column="name">Czynsz</DataCell>
        <DataCell column="method">Przelew</DataCell>
        <DataCell column="amount">2 450,00 zł</DataCell>
      </DataRow>
    </DataTable>
  )
}

describe('DataTable', () => {
  it('is a named card with group headers and rows', () => {
    renderWithProviders(<Table />)
    const card = screen.getByRole('region', { name: 'Usługi' })

    expect(within(card).getAllByRole('listitem')).toHaveLength(3)
    expect(within(card).getByText('Po terminie · 1 płatn.')).toBeTruthy()
  })

  it('sets the wide and the narrow column tracks on its container', () => {
    renderWithProviders(<Table />)
    const root: HTMLElement | null = screen.getByRole('region', { name: 'Usługi' }).parentElement

    expect(root?.style.getPropertyValue('--data-table-columns')).toBe('minmax(0, 1fr) 8rem 7rem')
    expect(root?.style.getPropertyValue('--data-table-columns-narrow')).toBe('minmax(0, 1fr) 7rem')
  })

  it('marks the cells and headers outside the key columns, so a narrow container hides them', () => {
    renderWithProviders(<Table />)
    const method = screen.getAllByText('Przelew')

    for (const cell of method) {
      expect(cell.getAttribute('data-extra')).toBe('true')
    }

    expect(screen.getByText('Metoda').getAttribute('data-extra')).toBe('true')
    expect(screen.getByText('Nazwa').getAttribute('data-extra')).toBeNull()
    expect(screen.getByText('Czynsz').getAttribute('data-extra')).toBeNull()
    expect(screen.getByText('Kwota').getAttribute('data-align')).toBe('end')
  })

  it('draws the leading bar only where a row asks for it, and hides it from a screen reader', () => {
    const { container } = renderWithProviders(<Table />)
    const bars = container.querySelectorAll('li > span[aria-hidden="true"]')

    expect(bars).toHaveLength(2)
    expect(bars[0]?.getAttribute('data-tone')).toBe('danger')
    expect(bars[1]?.getAttribute('data-tone')).toBeNull()
  })
})

function Tabs(): ReactElement {
  const [value, setValue] = useState('main')

  return (
    <InspectorTabs
      label="Sekcje usługi"
      value={value}
      onChange={setValue}
      tabs={[
        { value: 'main', label: 'Podstawowe', panel: <input aria-label="Tytuł" /> },
        {
          value: 'tags',
          label: 'Tagi',
          count: 3,
          hasError: true,
          panel: <input aria-label="Tag" />,
        },
      ]}
    />
  )
}

describe('InspectorTabs', () => {
  it('marks a tab with an error in words and shows the count', () => {
    renderWithProviders(<Tabs />)
    const tab = screen.getByRole('tab', { name: /Tagi/ })

    expect(tab.getAttribute('data-error')).toBe('true')
    expect(tab.textContent).toContain('3')
    expect(tab.textContent).toContain('zakładka zawiera błędy')
    expect(screen.getByRole('tab', { name: 'Podstawowe' }).getAttribute('data-error')).toBeNull()
  })

  it('switches panels and keeps the field of a hidden tab mounted', () => {
    renderWithProviders(<Tabs />)
    expect(screen.getByRole('tab', { name: 'Podstawowe' }).getAttribute('aria-selected')).toBe(
      'true',
    )
    fireEvent.click(screen.getByRole('tab', { name: /Tagi/ }))
    expect(screen.getByRole('tab', { name: /Tagi/ }).getAttribute('aria-selected')).toBe('true')
    expect(document.querySelector('input[aria-label="Tytuł"]')).not.toBeNull()
  })
})

describe('DataRowTitle', () => {
  it('is a button that calls back when clicked', () => {
    let clicks = 0

    renderWithProviders(
      <DataRowTitle
        onClick={() => {
          clicks += 1
        }}
      >
        Czynsz
      </DataRowTitle>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Czynsz' }))
    expect(clicks).toBe(1)
  })
})

describe('DataRowTitle as a link', () => {
  it('renders a router link to the record', async () => {
    const root = createRootRoute({
      component: () => <DataRowTitle to="/target">Czynsz</DataRowTitle>,
    })
    const router = createRouter({
      routeTree: root,
      history: createMemoryHistory({ initialEntries: ['/'] }),
    })

    renderWithProviders(<RouterProvider router={router} />)
    const link = await screen.findByRole('link', { name: 'Czynsz' })

    expect(link.getAttribute('href')).toBe('/target')
  })
})
