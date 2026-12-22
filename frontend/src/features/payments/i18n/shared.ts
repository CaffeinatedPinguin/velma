// Texts shared by the payments screens: money, day counts, amount input.
export const sharedTexts = {
  pl: {
    amountUnknown: 'kwota nieznana',
    noAmounts: 'brak kwot',
    incompleteSum: 'suma niepełna: część kwot jest nieznana',
    incompleteMark: '+ ?',
    days: {
      today: 'dziś',
      upcoming_one: 'za {{count}} dzień',
      upcoming_few: 'za {{count}} dni',
      upcoming_many: 'za {{count}} dni',
      upcoming_other: 'za {{count}} dni',
      overdue_one: '{{count}} dzień po terminie',
      overdue_few: '{{count}} dni po terminie',
      overdue_many: '{{count}} dni po terminie',
      overdue_other: '{{count}} dni po terminie',
    },
    amountError: {
      format: 'Wpisz kwotę, na przykład 12,50.',
      decimals: 'Kwota ma najwyżej dwa miejsca po przecinku.',
      tooLarge: 'Kwota jest za duża.',
    },
  },
  en: {
    amountUnknown: 'amount unknown',
    noAmounts: 'no amounts',
    incompleteSum: 'incomplete sum: some amounts are unknown',
    incompleteMark: '+ ?',
    days: {
      today: 'today',
      upcoming_one: 'in {{count}} day',
      upcoming_few: 'in {{count}} days',
      upcoming_many: 'in {{count}} days',
      upcoming_other: 'in {{count}} days',
      overdue_one: '{{count}} day overdue',
      overdue_few: '{{count}} days overdue',
      overdue_many: '{{count}} days overdue',
      overdue_other: '{{count}} days overdue',
    },
    amountError: {
      format: 'Enter an amount, for example 12.50.',
      decimals: 'The amount has at most two decimal places.',
      tooLarge: 'The amount is too large.',
    },
  },
} as const
