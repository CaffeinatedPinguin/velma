/** The texts of the payments error codes; every code of the server needs both languages. */
export const errorTexts = {
  pl: {
    payment_method_not_found: 'Nie znaleziono metody płatności.',
    payment_method_name_invalid: 'Nazwa metody płatności jest nieprawidłowa.',
    payment_method_field_not_allowed: 'To pole nie pasuje do wybranego rodzaju metody.',
    payment_method_expiry_incomplete: 'Podaj miesiąc i rok ważności karty.',
    payment_reminder_override_invalid: 'Tryb przypomnienia i liczba dni nie pasują do siebie.',
    payment_method_in_use:
      'Metoda jest w historii płatności, więc cyfr karty i daty ważności nie można zmienić.',
    payment_method_single_use_default:
      'Metoda jest domyślna w usłudze, więc nie może być kartą jednorazową.',
    payment_method_retired: 'Wycofana metoda nie może być wybrana.',
    payment_method_single_use_spent: 'Ta karta jednorazowa została już użyta przy innej płatności.',
    payment_service_not_found: 'Nie znaleziono usługi.',
    payment_service_title_invalid: 'Nazwa usługi jest nieprawidłowa.',
    payment_service_currency_required: 'Kwota domyślna wymaga waluty.',
    payment_provider_url_invalid:
      'Podaj pełny adres strony zaczynający się od http:// albo https://.',
    payment_service_end_date_required: 'Anulowanie odnowienia wymaga daty końca dostępu.',
    payment_service_end_before_start: 'Data końca jest wcześniejsza niż początek rytmu.',
    payment_service_method_retired: 'Wycofana metoda nie może być domyślna.',
    payment_service_method_single_use: 'Karta jednorazowa nie może być metodą domyślną usługi.',
    payment_date_out_of_range: 'Data jest poza obsługiwanym zakresem lat.',
    payment_schedule_too_long: 'Rytm od tej daty dałby zbyt wiele okresów. Sprawdź rok kotwicy.',
    schedule_change_not_allowed:
      'Nowy rytm może zacząć się tylko w pierwszym jeszcze niewygenerowanym okresie.',
    payment_service_already_renewed: 'Ta usługa została już odnowiona.',
    payment_service_has_renewal: 'Usługi z nowszym odnowieniem nie można usunąć.',
    payment_service_end_locked:
      'Data końca odnowionej usługi to początek odnowienia i nie można jej zmienić.',
    payment_renewal_anchor_invalid: 'Odnowienie musi zaczynać się po początku odnawianej usługi.',
    payment_renewal_conflicts_with_history:
      'Usługa ma już rozliczone płatności od daty odnowienia.',
    occurrence_not_found: 'Nie znaleziono płatności.',
    occurrence_already_settled: 'Płatność jest już rozliczona. Wczytano jej aktualny stan.',
    reminder_date_in_past: 'Data przypomnienia nie może być wcześniejsza niż dzisiaj.',
    occurrence_changed: 'Płatność zmieniła się w trakcie rozliczania. Spróbuj ponownie.',
    occurrence_not_settled: 'Wznowić można tylko płatność zapłaconą albo pominiętą.',
    occurrence_not_one_off: 'Usunąć można tylko płatność jednorazową.',
    occurrence_title_invalid: 'Tytuł płatności jest nieprawidłowy.',
    occurrence_target_not_allowed: 'Płatność można rozliczyć tylko jako zapłaconą albo pominiętą.',
    occurrence_amount_required: 'Zapłacona płatność wymaga kwoty. Zero jest dozwolone.',
    occurrence_amount_invalid:
      'Kwota musi być co najmniej 0 i mieć najwyżej dwa miejsca po przecinku.',
    occurrence_currency_required: 'Podaj walutę płatności.',
    occurrence_moment_out_of_range: 'Data zapłaty jest poza obsługiwanym zakresem lat.',
  },
  en: {
    payment_method_not_found: 'The payment method was not found.',
    payment_method_name_invalid: 'The payment method name is invalid.',
    payment_method_field_not_allowed: 'This field does not fit the chosen kind of method.',
    payment_method_expiry_incomplete: 'Enter both the month and the year of the card expiry.',
    payment_reminder_override_invalid: 'The reminder mode and the number of days do not agree.',
    payment_method_in_use:
      'The method is in the payment history, so the card digits and the expiry cannot change.',
    payment_method_single_use_default:
      'The method is the default of a service, so it cannot be a single-use card.',
    payment_method_retired: 'A retired method cannot be chosen.',
    payment_method_single_use_spent: 'This single-use card was already used for another payment.',
    payment_service_not_found: 'The service was not found.',
    payment_service_title_invalid: 'The service name is invalid.',
    payment_service_currency_required: 'A default amount needs a currency.',
    payment_provider_url_invalid: 'Enter a full address that starts with http:// or https://.',
    payment_service_end_date_required: 'Cancelling the renewal needs the date the access ends.',
    payment_service_end_before_start: 'The end date is before the start of the rhythm.',
    payment_service_method_retired: 'A retired method cannot be the default.',
    payment_service_method_single_use:
      'A single-use card cannot be the default method of a service.',
    payment_date_out_of_range: 'The date is outside the supported years.',
    payment_schedule_too_long:
      'The rhythm from this date would hold too many periods. Check the year of the anchor.',
    schedule_change_not_allowed:
      'The new rhythm can start only at the first period that is not generated yet.',
    payment_service_already_renewed: 'This service was already renewed.',
    payment_service_has_renewal: 'A service with a newer renewal cannot be deleted.',
    payment_service_end_locked:
      'The end date of a renewed service is the start of its renewal and cannot change.',
    payment_renewal_anchor_invalid:
      'The renewal must start after the start of the renewed service.',
    payment_renewal_conflicts_with_history:
      'The service already has settled payments on or after the renewal date.',
    occurrence_not_found: 'The payment was not found.',
    occurrence_already_settled: 'The payment is already settled. Its current state was loaded.',
    reminder_date_in_past: 'The reminder date cannot be before today.',
    occurrence_changed: 'The payment changed while it was being settled. Try again.',
    occurrence_not_settled: 'Only a paid or skipped payment can be reopened.',
    occurrence_not_one_off: 'Only a one-off payment can be deleted.',
    occurrence_title_invalid: 'The payment title is invalid.',
    occurrence_target_not_allowed: 'A payment can be settled only as paid or as skipped.',
    occurrence_amount_required: 'A paid payment needs an amount. Zero is allowed.',
    occurrence_amount_invalid: 'The amount must be at least 0 with at most two decimal places.',
    occurrence_currency_required: 'Enter the currency of the payment.',
    occurrence_moment_out_of_range: 'The date of payment is outside the supported years.',
  },
} as const
