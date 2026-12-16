package dev.velma.search;

import dev.velma.notes.Note;
import dev.velma.tags.Tag;
import java.util.List;

/** The bounded result sections of one search: matching notes and matching tags. */
public record SearchResult(List<Note> notes, List<Tag> tags) {

    public SearchResult {
        notes = List.copyOf(notes);
        tags = List.copyOf(tags);
    }
}
