package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.tags.Tag;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

class NoteListMigrationIntegrationTest extends NoteTestSupport {

    @Test
    void aLegacyNoteAndAnOldAppendSnapshotReadWithANullList() throws Exception {
        // given
        Person owner = person("note-migration-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        String tagId = tag.id().toString();
        UUID noteId = UUID.randomUUID();
        UUID requestId = UUID.randomUUID();
        String requestIdText = requestId.toString();
        String content = "Treść\n\nDopisek";
        Instant moment = Instant.parse("2025-07-01T09:00:00Z");
        String oldSnapshot = oldSnapshot(noteId, tagId, content, moment);
        insertLegacyNote(owner, noteId, tag.id(), moment);
        insertLegacyAppend(owner, noteId, requestId, oldSnapshot, moment);

        // when
        JsonNode note = readNote(owner, noteId);
        String appendRequest = appendBody("Dopisek", requestIdText);
        MvcResult retry = callAppend(owner, noteId, appendRequest);

        // then
        JsonNode response = bodyJson(retry);
        JsonNode responseNote = response.path("note");
        int appendedStart = response.path("appendedContentStart").asInt();
        long noteRows = countRows("note", "id", noteId);
        long appendRows = countRows("note_append", "note_id", noteId);
        assertStatus(retry, 200);
        assertNullField(note, "listId");
        assertText(note, "content", content);
        assertText(note, "title", "Stary");
        assertThat(elements(note, "tagIds")).containsExactly(tagId);
        assertBoolean(note, "pinned", true);
        assertBoolean(note, "archived", true);
        assertNullField(responseNote, "listId");
        assertText(responseNote, "content", content);
        assertThat(appendedStart).isEqualTo(7);
        assertThat(noteRows).isEqualTo(1L);
        assertThat(appendRows).isEqualTo(1L);
    }

    private String oldSnapshot(UUID noteId, String tagId, String content, Instant moment) throws Exception {
        Map<String, Object> snapshot = new LinkedHashMap<>();
        snapshot.put("id", noteId.toString());
        snapshot.put("title", "Stary");
        snapshot.put("content", content);
        snapshot.put("tagIds", List.of(tagId));
        snapshot.put("pinned", true);
        snapshot.put("archived", true);
        snapshot.put("createdAt", moment.toString());
        snapshot.put("updatedAt", moment.toString());

        return MAPPER.writeValueAsString(snapshot);
    }

    private void insertLegacyNote(Person owner, UUID noteId, UUID tagId, Instant moment) {
        UUID ownerId = owner.id().value();
        OffsetDateTime timestamp = OffsetDateTime.ofInstant(moment, ZoneOffset.UTC);
        jdbc().sql("insert into note"
                        + " (id, person_id, title, content, pinned, archived_at, created_at, updated_at)"
                        + " values (?, ?, ?, ?, true, ?, ?, ?)")
                .param(noteId)
                .param(ownerId)
                .param("Stary")
                .param("Treść\n\nDopisek")
                .param(timestamp)
                .param(timestamp)
                .param(timestamp)
                .update();

        jdbc().sql("insert into note_tag"
                        + " (id, person_id, note_id, tag_id, created_at, updated_at)"
                        + " values (?, ?, ?, ?, ?, ?)")
                .param(UUID.randomUUID())
                .param(ownerId)
                .param(noteId)
                .param(tagId)
                .param(timestamp)
                .param(timestamp)
                .update();
    }

    private void insertLegacyAppend(Person owner, UUID noteId, UUID requestId, String snapshot, Instant moment) {
        UUID ownerId = owner.id().value();
        OffsetDateTime timestamp = OffsetDateTime.ofInstant(moment, ZoneOffset.UTC);
        NoteAppend append = new NoteAppend(requestId, "Dopisek");
        String hash = append.contentHash();
        jdbc().sql("insert into note_append"
                        + " (id, person_id, note_id, request_id, content_hash,"
                        + " appended_content_start, response_snapshot, created_at, updated_at)"
                        + " values (?, ?, ?, ?, ?, 7, ?, ?, ?)")
                .param(UUID.randomUUID())
                .param(ownerId)
                .param(noteId)
                .param(requestId)
                .param(hash)
                .param(snapshot)
                .param(timestamp)
                .param(timestamp)
                .update();
    }
}
