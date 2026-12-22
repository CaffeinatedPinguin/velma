export const resources = {
  pl: {
    payments: {
      error: {
        payment_method_not_found: 'Nie znaleziono metody płatności.',
        payment_method_name_invalid: 'Nazwa metody płatności jest nieprawidłowa.',
        payment_method_field_not_allowed: 'To pole nie pasuje do wybranego rodzaju metody.',
        payment_method_expiry_incomplete: 'Podaj miesiąc i rok ważności karty.',
        payment_reminder_override_invalid: 'Tryb przypomnienia i liczba dni nie pasują do siebie.',
        payment_method_in_use:
          'Metoda jest w historii płatności, więc cyfr karty i daty ważności nie można zmienić.',
      },
    },
  },
  en: {
    payments: {
      error: {
        payment_method_not_found: 'The payment method was not found.',
        payment_method_name_invalid: 'The payment method name is invalid.',
        payment_method_field_not_allowed: 'This field does not fit the chosen kind of method.',
        payment_method_expiry_incomplete: 'Enter both the month and the year of the card expiry.',
        payment_reminder_override_invalid: 'The reminder mode and the number of days do not agree.',
        payment_method_in_use:
          'The method is in the payment history, so the card digits and the expiry cannot change.',
      },
    },
  },
} as const
