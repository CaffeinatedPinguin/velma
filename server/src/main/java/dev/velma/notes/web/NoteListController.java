package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteListService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of one note list of the authenticated person; every operation uses that person. */
@Tag(name = "note-lists")
@RestController
@RequiredArgsConstructor
final class NoteListController {

    private final NoteListService noteLists;

    @GetNoteListOperation
    @GetMapping(path = NoteListPaths.NOTE_LIST, produces = NoteListPaths.JSON)
    NoteListResponse getNoteList(@PathVariable UUID id, CurrentUser user) {
        var list = noteLists.get(personIdOf(user), id);
        return NoteListResponse.from(list);
    }

    @UpdateNoteListOperation
    @PutMapping(path = NoteListPaths.NOTE_LIST, consumes = NoteListPaths.JSON, produces = NoteListPaths.JSON)
    NoteListResponse updateNoteList(@PathVariable UUID id, @RequestBody NoteListRequest request, CurrentUser user) {
        var draft = request.toDraft();
        var list = noteLists.rename(personIdOf(user), id, draft);

        return NoteListResponse.from(list);
    }

    @DeleteNoteListOperation
    @DeleteMapping(path = NoteListPaths.NOTE_LIST)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteNoteList(@PathVariable UUID id, CurrentUser user) {
        noteLists.delete(personIdOf(user), id);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
