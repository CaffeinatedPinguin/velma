package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteMoveService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

/** The HTTP adapter of moving one note of the authenticated person to a note list or the Inbox. */
@Tag(name = "notes")
@RestController
@RequiredArgsConstructor
final class NoteListAssignmentController {

    private final NoteMoveService moves;

    @MoveNoteToListOperation
    @PutMapping(path = NotePaths.NOTE_LIST, consumes = NotePaths.JSON, produces = NotePaths.JSON)
    NoteResponse moveNoteToList(
            @PathVariable UUID id,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                            required = true,
                            content = @Content(schema = @Schema(implementation = NoteListAssignmentRequest.class)))
                    @RequestBody
                    @Nullable
                    JsonNode body,
            CurrentUser user) {
        var request = NoteListAssignmentRequest.parse(body);
        var note = moves.moveToList(personIdOf(user), id, request.toMove());

        return NoteResponse.from(note);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
