package dev.velma.search;

import dev.velma.notes.Note;
import dev.velma.tags.Tag;
import dev.velma.tasks.TaskList;
import dev.velma.tasks.TaskSearchHit;
import java.util.List;

/** The bounded result sections of one search: notes, tags, tasks and task lists. */
public record SearchResult(List<Note> notes, List<Tag> tags, List<TaskSearchHit> tasks, List<TaskList> taskLists) {

    public SearchResult {
        notes = List.copyOf(notes);
        tags = List.copyOf(tags);
        tasks = List.copyOf(tasks);
        taskLists = List.copyOf(taskLists);
    }

    /** The note and tag result without any task sections. */
    public SearchResult(List<Note> notes, List<Tag> tags) {
        this(notes, tags, List.of(), List.of());
    }
}
