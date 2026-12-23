package dev.velma.notes.web;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteService;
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

/** The HTTP adapter of one note of the authenticated person. */
@Tag(name = "notes")
@RestController
@RequiredArgsConstructor
final class NoteController {

    private final NoteService notes;

    @GetNoteOperation
    @GetMapping(path = NotePaths.NOTE, produces = NotePaths.JSON)
    NoteResponse getNote(@PathVariable UUID id, CurrentUser user) {
        PersonId person = personIdOf(user);
        var note = notes.get(person, id);

        return NoteResponse.from(note);
    }

    @UpdateNoteOperation
    @PutMapping(path = NotePaths.NOTE, consumes = NotePaths.JSON, produces = NotePaths.JSON)
    NoteResponse updateNote(@PathVariable UUID id, @RequestBody NoteRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var draft = request.toDraft();
        var note = notes.update(person, id, draft);

        return NoteResponse.from(note);
    }

    @DeleteNoteOperation
    @DeleteMapping(path = NotePaths.NOTE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteNote(@PathVariable UUID id, CurrentUser user) {
        notes.delete(personIdOf(user), id);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
