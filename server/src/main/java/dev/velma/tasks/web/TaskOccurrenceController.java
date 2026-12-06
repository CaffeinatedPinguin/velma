package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskOccurrenceService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the status of one occurrence of the authenticated person's repeating task. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class TaskOccurrenceController {

    private final TaskOccurrenceService occurrences;

    @SetTaskOccurrenceStatusOperation
    @PutMapping(path = TaskPaths.OCCURRENCE_STATUS, consumes = TaskPaths.JSON, produces = TaskPaths.JSON)
    TaskOccurrenceResponse setTaskOccurrenceStatus(
            @PathVariable UUID id,
            @PathVariable LocalDate date,
            @Valid @RequestBody TaskOccurrenceStatusRequest request,
            CurrentUser user) {
        var occurrence = occurrences.setOccurrenceStatus(personIdOf(user), id, date, request.status());
        return TaskOccurrenceResponse.from(occurrence);
    }

    @ClearTaskOccurrenceStatusOperation
    @DeleteMapping(path = TaskPaths.OCCURRENCE_STATUS)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void clearTaskOccurrenceStatus(@PathVariable UUID id, @PathVariable LocalDate date, CurrentUser user) {
        occurrences.clearOccurrenceStatus(personIdOf(user), id, date);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
