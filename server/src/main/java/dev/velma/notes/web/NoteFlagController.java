package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of pinning, unpinning, archiving and restoring one note. */
@Tag(name = "notes")
@RestController
@RequiredArgsConstructor
final class NoteFlagController {

    private final NoteService notes;

    @PatchNoteFlagsOperation
    @PatchMapping(path = NotePaths.NOTE, consumes = NotePaths.JSON, produces = NotePaths.JSON)
    NoteResponse patchNoteFlags(
            @PathVariable UUID id,
            @io.swagger.v3.oas.annotations.parameters.RequestBody(
                            required = true,
                            content =
                                    @Content(
                                            schema =
                                                    @Schema(
                                                            oneOf = {
                                                                NoteFlagsRequest.Pinned.class,
                                                                NoteFlagsRequest.Archived.class
                                                            })))
                    @RequestBody
                    NoteFlagsRequest request,
            CurrentUser user) {
        PersonId person = personIdOf(user);
        var change = request == null ? null : request.toChange();
        var note = notes.changeFlags(person, id, change);

        return NoteResponse.from(note);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
