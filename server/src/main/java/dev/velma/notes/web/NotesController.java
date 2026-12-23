package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the note collection; every operation uses the authenticated person. */
@Tag(name = "notes")
@RestController
@RequiredArgsConstructor
final class NotesController {

    private final NoteService notes;

    @ListNotesOperation
    @GetMapping(path = NotePaths.NOTES, produces = NotePaths.JSON)
    PageResponse<NoteResponse> listNotes(@Valid PageQuery query, NoteFilterRequest filter, CurrentUser user) {
        PersonId person = personIdOf(user);
        var noteFilter = filter.toFilter();
        var page = notes.list(person, noteFilter, query);
        var items = page.items().stream().map(NoteResponse::from).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreateNoteOperation
    @PostMapping(path = NotePaths.NOTES, consumes = NotePaths.JSON, produces = NotePaths.JSON)
    ResponseEntity<NoteResponse> createNote(@RequestBody NoteRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var draft = request.toDraft();
        var note = notes.create(person, draft);
        var response = NoteResponse.from(note);
        var location = NotePaths.locationOf(note.id());

        return ResponseEntity.created(location).body(response);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
