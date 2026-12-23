package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

class NoteArchiveIntegrationTest extends NoteTestSupport {

    @Test
    void anArchivedNoteRefusesEditionAndAppendAndCanStillBeRestored() throws Exception {
        // given
        Person owner = person("note-archive-" + UUID.randomUUID());
        JsonNode created = createNote(owner, "Stary", "Treść");
        UUID id = uuidOf(created);
        assertStatus(callPatch(owner, id, "{\"archived\":true}"), 200);
        String requestId = UUID.randomUUID().toString();
        String appendRequestBody = appendBody("Dopisek", requestId);

        // when
        String updateBody = noteBody(null, "Nowa", List.of());
        MvcResult update = callUpdate(owner, id, updateBody);
        MvcResult append = callAppend(owner, id, appendRequestBody);

        // then
        assertStatus(update, 409);
        assertText(bodyJson(update), "code", NoteError.NOTE_ARCHIVED.getCode());
        assertStatus(append, 409);
        assertText(bodyJson(append), "code", NoteError.NOTE_ARCHIVED.getCode());
        assertText(readNote(owner, id), "content", "Treść");
        assertText(readNote(owner, id), "title", "Stary");
        assertThat(countRows("note_append", "note_id", id)).isZero();
    }

    @Test
    void anotherPersonsNoteIsNotFoundForEveryWriteAndStaysUntouched() throws Exception {
        // given
        Person owner = person("note-load-" + UUID.randomUUID());
        Person other = person("note-load-other-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, "Moja", "Treść"));
        String requestId = UUID.randomUUID().toString();
        String appendRequestBody = appendBody("Dopisek", requestId);
        String updateBody = noteBody(null, "Cudza", List.of());

        // when
        MvcResult update = callUpdate(other, id, updateBody);
        MvcResult pin = callPatch(other, id, "{\"pinned\":true}");
        MvcResult append = callAppend(other, id, appendRequestBody);
        MvcResult delete = callDelete(other, id);

        // then
        assertStatus(update, 404);
        assertStatus(pin, 404);
        assertStatus(append, 404);
        assertStatus(delete, 404);
        JsonNode updateJson = bodyJson(update);
        JsonNode stored = readNote(owner, id);
        assertText(updateJson, "code", NoteError.NOTE_NOT_FOUND.getCode());
        assertText(stored, "title", "Moja");
        assertText(stored, "content", "Treść");
    }

    @Test
    void anArchivedNoteCanBePinnedAndRestoredAndThenEdited() throws Exception {
        // given
        Person owner = person("note-archive-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "Treść"));
        assertStatus(callPatch(owner, id, "{\"archived\":true}"), 200);

        // when
        MvcResult pinned = callPatch(owner, id, "{\"pinned\":true}");
        MvcResult restored = callPatch(owner, id, "{\"archived\":false}");
        String updateBody = noteBody(null, "Nowa treść", List.of());
        MvcResult updated = callUpdate(owner, id, updateBody);

        // then
        assertStatus(pinned, 200);
        assertBoolean(bodyJson(pinned), "pinned", true);
        assertBoolean(bodyJson(pinned), "archived", true);
        assertStatus(restored, 200);
        assertBoolean(bodyJson(restored), "archived", false);
        assertStatus(updated, 200);
        assertText(readNote(owner, id), "content", "Nowa treść");
    }

    @Test
    void anAcceptedAppendCanBeRetriedAfterArchiving() throws Exception {
        // given
        Person owner = person("note-archive-retry-" + UUID.randomUUID());
        JsonNode created = createNote(owner, null, "Treść");
        UUID id = uuidOf(created);
        String requestId = UUID.randomUUID().toString();
        String body = appendBody("Dopisek", requestId);
        MvcResult firstResponse = callAppend(owner, id, body);
        JsonNode first = bodyJson(firstResponse);
        MvcResult archived = callPatch(owner, id, "{\"archived\":true}");
        assertStatus(archived, 200);

        // when
        MvcResult retry = callAppend(owner, id, body);

        // then
        JsonNode retryBody = bodyJson(retry);
        JsonNode currentNote = readNote(owner, id);
        long appendCount = countRows("note_append", "note_id", id);
        assertStatus(retry, 200);
        assertThat(retryBody).isEqualTo(first);
        assertText(currentNote, "content", "Treść\n\nDopisek");
        assertThat(appendCount).isEqualTo(1L);
    }
}
