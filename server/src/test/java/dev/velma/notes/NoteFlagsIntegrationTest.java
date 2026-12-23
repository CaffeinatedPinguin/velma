package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.tags.Tag;
import dev.velma.testsupport.ContractFile;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

class NoteFlagsIntegrationTest extends NoteTestSupport {

    @Test
    void archivingReturnsTheFullDocument() throws Exception {
        // given
        Person owner = person("note-flags-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        String tagId = tag.id().toString();
        List<UUID> tagIds = List.of(tag.id());
        JsonNode created = createNote(owner, "Tytuł", "Treść", tagIds);
        UUID id = uuidOf(created);
        JsonNode stored = readNote(owner, id);
        String createdAtText = text(stored, "createdAt");
        Instant createdAt = Instant.parse(createdAtText);

        // when
        MvcResult result = callPatch(owner, id, "{\"archived\":true}");

        // then
        JsonNode body = bodyJson(result);
        assertStatus(result, 200);
        assertText(body, "id", id.toString());
        assertText(body, "title", "Tytuł");
        assertText(body, "content", "Treść");
        assertThat(elements(body, "tagIds")).containsExactly(tagId);
        assertBoolean(body, "pinned", false);
        assertBoolean(body, "archived", true);
        String bodyCreatedAtText = text(body, "createdAt");
        Instant bodyCreatedAt = Instant.parse(bodyCreatedAtText);
        Instant expectedCreatedAt = createdAt.truncatedTo(ChronoUnit.MICROS);
        assertThat(bodyCreatedAt.truncatedTo(ChronoUnit.MICROS)).isEqualTo(expectedCreatedAt);
    }

    @Test
    void eachFlagIsChangedByItsOwnRequestAndPinningDoesNotTouchTheArchive() throws Exception {
        // given
        Person owner = person("note-flags-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "Treść"));
        assertStatus(callPatch(owner, id, "{\"archived\":true}"), 200);
        assertStatus(callPatch(owner, id, "{\"pinned\":true}"), 200);

        // when
        MvcResult unpinned = callPatch(owner, id, "{\"pinned\":false}");

        // then
        JsonNode afterUnpin = bodyJson(unpinned);
        assertStatus(unpinned, 200);
        assertBoolean(afterUnpin, "pinned", false);
        assertBoolean(afterUnpin, "archived", true);

        // when
        MvcResult restored = callPatch(owner, id, "{\"archived\":false}");

        // then
        JsonNode afterRestore = bodyJson(restored);
        assertStatus(restored, 200);
        assertBoolean(afterRestore, "pinned", false);
        assertBoolean(afterRestore, "archived", false);
    }

    @Test
    void rejectsABodyWithoutExactlyOneNonNullKnownFlag() throws Exception {
        // given
        Person owner = person("note-flags-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "Treść"));

        // when
        MvcResult empty = callPatch(owner, id, "{}");
        MvcResult both = callPatch(owner, id, "{\"pinned\":true,\"archived\":false}");
        MvcResult nullPinned = callPatch(owner, id, "{\"pinned\":null}");
        MvcResult nullArchived = callPatch(owner, id, "{\"archived\":null}");
        MvcResult notBoolean = callPatch(owner, id, "{\"pinned\":\"yes\"}");
        MvcResult unknown = callPatch(owner, id, "{\"pinned\":true,\"extra\":true}");
        MvcResult noBody = perform(patchNote(owner, id, ""));

        // then
        assertStatus(empty, 400);
        assertText(bodyJson(empty), "code", NoteError.NOTE_FLAGS_INVALID.getCode());
        assertStatus(both, 400);
        assertText(bodyJson(both), "code", NoteError.NOTE_FLAGS_INVALID.getCode());
        assertStatus(nullPinned, 400);
        assertText(bodyJson(nullPinned), "code", NoteError.NOTE_FLAGS_INVALID.getCode());
        assertStatus(nullArchived, 400);
        assertStatus(notBoolean, 400);
        assertText(bodyJson(notBoolean), "code", NoteError.NOTE_FLAGS_INVALID.getCode());
        assertStatus(unknown, 400);
        assertText(bodyJson(unknown), "code", "unknown_field");
        assertStatus(noBody, 400);
        assertBoolean(readNote(owner, id), "pinned", false);
        assertBoolean(readNote(owner, id), "archived", false);
    }

    @Test
    void patchDoesNotOverwriteTheAppendedContentOrTheTags() throws Exception {
        // given
        Person owner = person("note-flags-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Projekty");
        String tagId = tag.id().toString();
        List<UUID> tagIds = List.of(tag.id());
        JsonNode created = createNote(owner, "Tytuł", "start", tagIds);
        UUID id = uuidOf(created);
        String requestId = UUID.randomUUID().toString();
        String appendRequestBody = appendBody("fragment", requestId);
        assertStatus(callAppend(owner, id, appendRequestBody), 200);

        // when
        MvcResult result = callPatch(owner, id, "{\"pinned\":true}");

        // then
        JsonNode body = bodyJson(result);
        assertStatus(result, 200);
        assertText(body, "title", "Tytuł");
        assertText(body, "content", "start\n\nfragment");
        assertThat(elements(body, "tagIds")).containsExactly(tagId);
        assertBoolean(body, "pinned", true);
        assertBoolean(body, "archived", false);
    }

    @Test
    void theContractDescribesTwoFlagVariants() throws Exception {
        // given
        Path contractPath = ContractFile.path();
        String contractText = Files.readString(contractPath);
        JsonNode contract = MAPPER.readTree(contractText);

        // when
        JsonNode request = contract.path("paths")
                .path("/api/v1/notes/{id}")
                .path("patch")
                .path("requestBody")
                .path("content")
                .path("application/json")
                .path("schema");

        JsonNode variants = request.path("oneOf");

        // then
        assertThat(variants.isArray()).as("PATCH flags must be a oneOf schema").isTrue();
        assertThat(variants.size()).isEqualTo(2);
        assertThat(variantProperties(contract, variants)).containsExactlyInAnyOrder("pinned", "archived");
    }

    private static List<String> variantProperties(JsonNode contract, JsonNode variants) {
        List<String> properties = new ArrayList<>();
        for (JsonNode variant : variants) {
            String reference = variant.path("$ref").asString();
            String name = reference.substring(reference.lastIndexOf('/') + 1);
            JsonNode schema = contract.path("components").path("schemas").path(name);
            schema.path("properties").propertyNames().forEach(properties::add);
        }

        return properties;
    }
}
