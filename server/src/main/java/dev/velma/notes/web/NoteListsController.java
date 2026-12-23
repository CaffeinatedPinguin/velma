package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteListService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the note-list collection; every operation uses the authenticated person. */
@Tag(name = "note-lists")
@RestController
@RequiredArgsConstructor
final class NoteListsController {

    private final NoteListService noteLists;

    @GetNoteListsOperation
    @GetMapping(path = NoteListPaths.NOTE_LISTS, produces = NoteListPaths.JSON)
    PageResponse<NoteListResponse> listNoteLists(@Valid PageQuery query, CurrentUser user) {
        var page = noteLists.list(personIdOf(user), query);
        var items = page.items().stream().map(NoteListResponse::from).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreateNoteListOperation
    @PostMapping(path = NoteListPaths.NOTE_LISTS, consumes = NoteListPaths.JSON, produces = NoteListPaths.JSON)
    ResponseEntity<NoteListResponse> createNoteList(@RequestBody CreateNoteListRequest request, CurrentUser user) {
        var list = noteLists.create(personIdOf(user), request.toDraft());
        UUID id = list.id();
        var location = NoteListPaths.locationOf(id);

        return ResponseEntity.created(location).body(NoteListResponse.from(list));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
