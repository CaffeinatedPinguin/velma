export const resources = {
  pl: {
    notifications: {
      error: {
        notification_encryption_unavailable:
          'Serwer nie ma skonfigurowanego szyfrowania kluczy powiadomień.',
        pushover_not_configured: 'Najpierw zapisz klucze Pushover.',
        pushover_test_failed:
          'Nie udało się wysłać wiadomości testowej. Sprawdź klucze i spróbuj ponownie.',
      },
    },
  },
  en: {
    notifications: {
      error: {
        notification_encryption_unavailable:
          'The server has no notification key encryption configured.',
        pushover_not_configured: 'Save the Pushover keys first.',
        pushover_test_failed: 'Could not send the test message. Check the keys and try again.',
      },
    },
  },
} as const
