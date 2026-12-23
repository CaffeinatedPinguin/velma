package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of appending a fragment to one note of the authenticated person. */
@Tag(name = "notes")
@RestController
@RequiredArgsConstructor
final class NoteAppendController {

    private final NoteService notes;

    @AppendNoteOperation
    @PostMapping(path = NotePaths.APPEND, consumes = NotePaths.JSON, produces = NotePaths.JSON)
    ResponseEntity<AppendNoteResponse> appendNote(
            @PathVariable UUID id, @Valid @RequestBody NoteAppendRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var append = request.toAppend();
        var result = notes.append(person, id, append);
        var note = NoteResponse.from(result.note());
        var response = new AppendNoteResponse(note, result.appendedContentStart());

        return ResponseEntity.ok(response);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
