export const resources = {
  pl: {
    notes: {
      error: {
        note_not_found: 'Nie znaleziono notatki.',
        note_archived: 'Notatka jest zarchiwizowana. Przywróć ją, aby ją zmienić.',
        note_content_invalid: 'Treść notatki jest nieprawidłowa.',
        note_title_invalid: 'Tytuł notatki jest za długi.',
        note_tags_invalid: 'Notatka może mieć najwyżej 20 tagów.',
        note_flags_invalid: 'Zmień dokładnie jedną flagę notatki.',
        append_request_conflict: 'Ta próba dopisania została już użyta z inną treścią.',
      },
    },
  },
  en: {
    notes: {
      error: {
        note_not_found: 'The note was not found.',
        note_archived: 'The note is archived. Restore it to change it.',
        note_content_invalid: 'The note content is invalid.',
        note_title_invalid: 'The note title is too long.',
        note_tags_invalid: 'A note can have at most 20 tags.',
        note_flags_invalid: 'Change exactly one note flag.',
        append_request_conflict: 'This append request was already used with different content.',
      },
    },
  },
} as const
