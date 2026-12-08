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
        Person owner = person("note-archive-retry-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "Treść"));
        String requestId = UUID.randomUUID().toString();
        String body = appendBody("Dopisek", requestId);
        JsonNode first = bodyJson(callAppend(owner, id, body));
        assertStatus(callPatch(owner, id, "{\"archived\":true}"), 200);

        MvcResult retry = callAppend(owner, id, body);

        assertStatus(retry, 200);
        assertThat(bodyJson(retry)).isEqualTo(first);
        assertText(readNote(owner, id), "content", "Treść\n\nDopisek");
        assertThat(countRows("note_append", "note_id", id)).isEqualTo(1L);
    }
}
