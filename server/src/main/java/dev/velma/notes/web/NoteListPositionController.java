package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteListService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of moving one note list to another position in the person's catalog. */
@Tag(name = "note-lists")
@RestController
@RequiredArgsConstructor
final class NoteListPositionController {

    private final NoteListService noteLists;

    @MoveNoteListOperation
    @PutMapping(path = NoteListPaths.POSITION, consumes = NoteListPaths.JSON, produces = NoteListPaths.JSON)
    List<NoteListResponse> moveNoteList(
            @PathVariable UUID id, @RequestBody NoteListPositionRequest request, CurrentUser user) {
        var lists = noteLists.move(personIdOf(user), id, request.targetPosition());
        return lists.stream().map(NoteListResponse::from).toList();
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
