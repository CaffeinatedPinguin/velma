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
        note_list_not_found: 'Nie znaleziono listy notatek.',
        note_list_name_invalid: 'Nazwa listy notatek musi mieć od 1 do 120 znaków.',
        note_list_position_invalid: 'Pozycja listy notatek jest nieprawidłowa.',
        note_list_not_empty: 'Nie można usunąć listy, która ma notatki.',
        invalid_note_filter: 'Filtr notatek jest nieprawidłowy.',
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
        note_list_not_found: 'The note list was not found.',
        note_list_name_invalid: 'The note list name must be 1 to 120 characters long.',
        note_list_position_invalid: 'The note list position is invalid.',
        note_list_not_empty: 'A note list with notes cannot be deleted.',
        invalid_note_filter: 'The note filter is invalid.',
        append_request_conflict: 'This append request was already used with different content.',
      },
    },
  },
} as const
