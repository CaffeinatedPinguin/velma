import { month, row, total, UNKNOWN } from './paymentDashboardApi'

export const OVERDUE = row({
  id: 'occ-late',
  title: 'Ubezpieczenie',
  bucket: 'OVERDUE',
  overdue: true,
  amount: 320,
  dueDate: '2026-12-15',
  dueInDays: -8,
  carried: true,
  month: '2026-11',
})
export const RENT = row({ id: 'occ-rent', title: 'Czynsz' })
export const POWER = row({
  id: 'occ-power',
  title: 'Prąd',
  amount: 186.4,
  tags: [{ id: 't', name: 'Dom' }],
})
export const GAS = row({
  id: 'occ-gas',
  title: 'Gaz',
  bucket: 'AWAITING_INVOICE',
  status: 'AWAITING_INVOICE',
  amount: null,
  dueDate: null,
  dueInDays: null,
  payNow: false,
})
export const ONE_OFF = row({
  id: 'occ-oneoff',
  title: 'Naprawa',
  bucket: 'AWAITING_INVOICE',
  origin: 'ONE_OFF',
  amount: null,
  currency: null,
  dueDate: null,
  dueInDays: null,
  month: null,
  undated: true,
  payNow: false,
})
export const PAID = row({
  id: 'occ-paid',
  title: 'Spotify',
  bucket: 'SETTLED',
  status: 'PAID_MANUAL',
  amount: 6.99,
  currency: 'EUR',
  dueDate: '2026-12-02',
  dueInDays: -21,
  payNow: false,
})

export const FULL = month({
  rows: [OVERDUE, RENT, POWER, GAS, ONE_OFF, PAID],
  owed: {
    awaitingCount: 2,
    overdueCount: 1,
    queueCount: 3,
    currencies: [
      {
        currency: 'PLN',
        toPay: total(2956.4),
        awaitingInvoice: total(0, {
          hasData: true,
          knownCount: 0,
          unknownCount: 1,
          incomplete: true,
        }),
      },
    ],
  },
  progress: { settled: 1, total: 6 },
  averageMonthlyCost: [{ currency: 'PLN', amount: 3711 }],
  history: [
    { month: '2026-11', currencies: [{ currency: 'PLN', settled: total(0) }] },
    { month: '2026-10', currencies: [{ currency: 'PLN', settled: UNKNOWN }] },
    { month: '2026-09', currencies: [] },
  ],
})
