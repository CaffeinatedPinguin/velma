package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskOccurrenceService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of listing the authenticated person's task occurrences. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class TaskOccurrencesController {

    private final TaskOccurrenceService occurrences;

    @ListTaskOccurrencesOperation
    @GetMapping(path = TaskPaths.OCCURRENCES, produces = TaskPaths.JSON)
    List<TaskOccurrenceResponse> listTaskOccurrences(
            @RequestParam(name = "from") LocalDate from, @RequestParam(name = "to") LocalDate to, CurrentUser user) {
        return occurrences.occurrences(personIdOf(user), from, to).stream()
                .map(TaskOccurrenceResponse::from)
                .toList();
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
