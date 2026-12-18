package dev.velma.tasks;

import dev.velma.files.FileService;
import dev.velma.identity.PersonId;
import dev.velma.tasks.internal.TaskStore;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Removes a task and its attachment metadata in one transaction, cleaning content after commit. */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskDeletionService {

    private final TaskStore store;

    private final FileService files;

    /**
     * Removes the task physically; its tag assignments, occurrence statuses and attachment links go
     * through the database cascade and its attachment metadata is removed in the same transaction,
     * with the stored content cleaned after commit.
     */
    @Transactional
    public void delete(PersonId person, UUID id) {
        List<UUID> fileIds = store.delete(person, id).orElseThrow(() -> {
            log.info("Rejected a delete: task {} of person {} does not exist.", id, person.value());
            return TaskError.TASK_NOT_FOUND.exception();
        });
        files.detachAll(person, fileIds);
        log.info("Deleted task {} of person {}.", id, person.value());
    }
}
