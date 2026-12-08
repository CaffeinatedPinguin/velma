package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.tags.Tag;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class NoteAppendIntegrationTest extends NoteTestSupport {

    private static final long WAIT_SECONDS = 120;

    private static final int PARALLEL_THREADS = 2;

    @Test
    void appendsAParagraphAndPreservesTheMetadata() throws Exception {
        // given
        Person owner = person("note-append-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        String tagId = tag.id().toString();
        List<UUID> tagIds = List.of(tag.id());
        JsonNode created = createNote(owner, "Tytuł", "start", tagIds);
        UUID id = uuidOf(created);
        JsonNode stored = readNote(owner, id);
        String createdAtText = text(stored, "createdAt");
        Instant createdAt = Instant.parse(createdAtText);
        String requestId = UUID.randomUUID().toString();
        String body = appendBody("fragment", requestId);

        // when
        MvcResult result = callAppend(owner, id, body);

        // then
        JsonNode response = bodyJson(result);
        JsonNode note = response.path("note");
        assertStatus(result, 200);
        assertText(note, "content", "start\n\nfragment");
        int appendedStart = response.path("appendedContentStart").asInt();
        String appendedText = text(note, "content").substring(7);
        assertThat(appendedStart).isEqualTo(7);
        assertThat(appendedText).isEqualTo("fragment");
        assertText(note, "title", "Tytuł");
        assertThat(elements(note, "tagIds")).containsExactly(tagId);
        assertBoolean(note, "pinned", false);
        assertBoolean(note, "archived", false);
        String noteCreatedAtText = text(note, "createdAt");
        Instant noteCreatedAt = Instant.parse(noteCreatedAtText);
        Instant expectedCreatedAt = createdAt.truncatedTo(ChronoUnit.MICROS);
        assertThat(noteCreatedAt.truncatedTo(ChronoUnit.MICROS)).isEqualTo(expectedCreatedAt);
        assertThat(countRows("note_append", "note_id", id)).isEqualTo(1L);
        assertText(readNote(owner, id), "content", "start\n\nfragment");
    }

    @Test
    void aRetryWithTheSameKeyAndContentDoesNotDuplicateAndReturnsTheOriginalOffset() throws Exception {
        // given
        Person owner = person("note-append-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "start"));
        String requestId = UUID.randomUUID().toString();
        String body = appendBody("fragment", requestId);
        JsonNode first = bodyJson(callAppend(owner, id, body));

        // when
        MvcResult retry = callAppend(owner, id, body);

        // then
        JsonNode response = bodyJson(retry);
        assertStatus(retry, 200);
        assertText(response.path("note"), "content", "start\n\nfragment");
        int retriedStart = response.path("appendedContentStart").asInt();
        int firstStart = first.path("appendedContentStart").asInt();
        assertThat(retriedStart).isEqualTo(firstStart);
        assertThat(countRows("note_append", "note_id", id)).isEqualTo(1L);
    }

    @Test
    void retriesReturnTheOriginalNoteSnapshotAfterAnEdit() throws Exception {
        // given
        Person owner = person("note-append-snapshot-" + UUID.randomUUID());
        JsonNode created = createNote(owner, "Przed", "start");
        UUID id = uuidOf(created);
        String requestId = UUID.randomUUID().toString();
        String body = appendBody("fragment", requestId);
        MvcResult firstResponse = callAppend(owner, id, body);
        JsonNode first = bodyJson(firstResponse);
        String updateBody = noteBody("Po", "nowa treść", List.of());
        MvcResult update = callUpdate(owner, id, updateBody);
        assertStatus(update, 200);

        // when
        MvcResult retry = callAppend(owner, id, body);

        // then
        JsonNode retryBody = bodyJson(retry);
        JsonNode currentNote = readNote(owner, id);
        assertStatus(retry, 200);
        assertThat(retryBody).isEqualTo(first);
        assertText(currentNote, "content", "nowa treść");
    }

    @Test
    void rejectsMoreThanTwentyDistinctTags() throws Exception {
        // given
        Person owner = person("note-tag-limit-" + UUID.randomUUID());
        List<UUID> tagIds = IntStream.range(0, NoteDraft.TAG_MAX_COUNT + 1)
                .mapToObj(index -> {
                    var tag = tagOf(owner, "tag-" + index);
                    return tag.id();
                })
                .toList();
        String body = noteBody(null, "Treść", tagIds);

        // when
        MvcResult result = callCreate(owner, body);

        // then
        JsonNode response = bodyJson(result);
        assertStatus(result, 400);
        assertText(response, "code", NoteError.NOTE_TAGS_INVALID.getCode());
        String pointer = response.path("errors").get(0).path("pointer").asText();
        assertThat(pointer).isEqualTo("/tagIds");
    }

    @Test
    void theSameKeyWithOtherContentAnswersConflictAndKeepsTheNote() throws Exception {
        // given
        Person owner = person("note-append-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "start"));
        String requestId = UUID.randomUUID().toString();
        String firstBody = appendBody("pierwszy", requestId);
        MvcResult first = callAppend(owner, id, firstBody);
        assertStatus(first, 200);

        // when
        String conflictBody = appendBody("inny", requestId);
        MvcResult conflict = callAppend(owner, id, conflictBody);

        // then
        assertStatus(conflict, 409);
        assertText(bodyJson(conflict), "code", NoteError.APPEND_REQUEST_CONFLICT.getCode());
        assertText(readNote(owner, id), "content", "start\n\npierwszy");
    }

    @Test
    void rejectsBlankFragmentsAndAnOverlongResultWithoutChangingTheNote() throws Exception {
        // given
        Person owner = person("note-append-" + UUID.randomUUID());
        String almostFull = "a".repeat(NoteDraft.CONTENT_MAX_LENGTH - 10);
        UUID id = uuidOf(createNote(owner, null, almostFull));
        String requestId = UUID.randomUUID().toString();
        String overLong = "b".repeat(11);

        // when
        String blankId = UUID.randomUUID().toString();
        String blankBody = appendBody("   \n\t ", blankId);
        MvcResult blank = callAppend(owner, id, blankBody);
        String emptyId = UUID.randomUUID().toString();
        String emptyBody = appendBody("", emptyId);
        MvcResult empty = callAppend(owner, id, emptyBody);
        String tooLongBody = appendBody(overLong, requestId);
        MvcResult tooLong = callAppend(owner, id, tooLongBody);

        // then
        assertStatus(blank, 400);
        assertText(bodyJson(blank), "code", NoteError.NOTE_CONTENT_INVALID.getCode());
        assertStatus(empty, 400);
        assertStatus(tooLong, 400);
        assertText(bodyJson(tooLong), "code", NoteError.NOTE_CONTENT_INVALID.getCode());
        assertText(readNote(owner, id), "content", almostFull);
        assertThat(countRows("note_append", "note_id", id)).isZero();
    }

    @Test
    void anotherPersonsNoteAnswers404AndKeepsTheContent() throws Exception {
        // given
        Person owner = person("note-append-owner-" + UUID.randomUUID());
        Person other = person("note-append-other-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "Sekret"));
        String requestId = UUID.randomUUID().toString();
        String body = appendBody("Przejęte", requestId);

        // when
        MvcResult result = callAppend(other, id, body);

        // then
        assertStatus(result, 404);
        assertText(readNote(owner, id), "content", "Sekret");
        assertThat(countRows("note_append", "note_id", id)).isZero();
    }

    @Test
    void countsTheAppendedStartInCodePoints() throws Exception {
        // given
        Person owner = person("note-append-offset-" + UUID.randomUUID());
        String emoji = new String(Character.toChars(0x1F600));
        UUID id = uuidOf(createNote(owner, null, emoji));
        String requestId = UUID.randomUUID().toString();
        String body = appendBody("fragment", requestId);

        // when
        MvcResult result = callAppend(owner, id, body);

        // then
        JsonNode response = bodyJson(result);
        String content = text(response.path("note"), "content");
        assertStatus(result, 200);
        assertThat(content).isEqualTo(emoji + "\n\nfragment");
        int appendedStart = response.path("appendedContentStart").asInt();
        assertThat(appendedStart).isEqualTo(3);
        int fragmentStart = content.offsetByCodePoints(0, appendedStart);
        assertThat(content.substring(fragmentStart)).isEqualTo("fragment");
    }

    @Test
    void aFragmentThatFillsTheCodePointLimitIsAcceptedAndOneMoreCodePointIsNot() throws Exception {
        // given
        Person owner = person("note-append-limit-" + UUID.randomUUID());
        String emoji = new String(Character.toChars(0x1F600));
        String almostFull = emoji.repeat(NoteDraft.CONTENT_MAX_LENGTH - 3);
        UUID id = uuidOf(createNote(owner, null, almostFull));

        // when
        String acceptedRequestId = UUID.randomUUID().toString();
        String rejectedRequestId = UUID.randomUUID().toString();
        String acceptedBody = appendBody(emoji, acceptedRequestId);
        String rejectedBody = appendBody(emoji, rejectedRequestId);
        MvcResult accepted = callAppend(owner, id, acceptedBody);
        MvcResult rejected = callAppend(owner, id, rejectedBody);

        // then
        assertStatus(accepted, 200);
        JsonNode acceptedNote = bodyJson(accepted).path("note");
        String acceptedContent = text(acceptedNote, "content");
        int acceptedLength = acceptedContent.codePointCount(0, acceptedContent.length());
        assertThat(acceptedLength).isEqualTo(NoteDraft.CONTENT_MAX_LENGTH);
        assertStatus(rejected, 400);
        assertText(bodyJson(rejected), "code", NoteError.NOTE_CONTENT_INVALID.getCode());
    }

    @Test
    void twoParallelAppendsKeepBothFragments() throws Exception {
        // given
        Person owner = person("note-append-parallel-" + UUID.randomUUID());
        UUID id = uuidOf(createNote(owner, null, "start"));
        ExecutorService executor = Executors.newFixedThreadPool(PARALLEL_THREADS);
        CountDownLatch ready = new CountDownLatch(PARALLEL_THREADS);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Callable<Integer> first = gated(ready, start, () -> appendStatus(owner, id, "pierwszy"));
            Callable<Integer> second = gated(ready, start, () -> appendStatus(owner, id, "drugi"));

            // when
            Future<Integer> firstFuture = executor.submit(first);
            Future<Integer> secondFuture = executor.submit(second);
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            int firstStatus = firstFuture.get(WAIT_SECONDS, TimeUnit.SECONDS);
            int secondStatus = secondFuture.get(WAIT_SECONDS, TimeUnit.SECONDS);

            // then
            String content = text(readNote(owner, id), "content");
            assertThat(firstStatus).isEqualTo(200);
            assertThat(secondStatus).isEqualTo(200);
            assertThat(content).contains("pierwszy").contains("drugi").startsWith("start\n\n");
            assertThat(countRows("note_append", "note_id", id)).isEqualTo(2L);
        } finally {
            executor.shutdownNow();
        }
    }

    private int appendStatus(Person owner, UUID id, String fragment) throws Exception {
        String requestId = UUID.randomUUID().toString();
        String body = appendBody(fragment, requestId);
        MockHttpServletRequestBuilder request = appendNote(owner, id, body);
        MvcResult result = perform(request);
        return statusOf(result);
    }

    private static <T> Callable<T> gated(CountDownLatch ready, CountDownLatch start, Callable<T> action) {
        return () -> {
            ready.countDown();
            start.await();
            return action.call();
        };
    }
}
