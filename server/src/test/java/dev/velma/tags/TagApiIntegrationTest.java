package dev.velma.tags;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.ApiException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TagApiIntegrationTest extends SecurityIntegrationTest {

    private static final String TAGS_PATH = "/api/v1/tags";

    private static final String TAG_PATH = TAGS_PATH + "/{id}";

    private static final int TWO_CALLERS = 2;

    private static final long WAIT_SECONDS = 120;

    private static final long LOCK_WAIT_SECONDS = 10;

    private static final long LOCK_POLL_MILLIS = 10;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void trimsEdgesAndRemovesOneLeadingHash() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        String body = nameBody("  #Praca  ");

        // when
        MvcResult result = perform(postTag(owner, body));

        // then
        JsonNode response = bodyJson(result);
        String id = response.path("id").asString();
        String name = response.path("name").asString();
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(name).isEqualTo("Praca");
        assertThat(headerOf(result, HttpHeaders.LOCATION)).isEqualTo(TAGS_PATH + "/" + id);
    }

    @Test
    void rejectsAnEmptyAndAnOversizedNameWithANamePointer() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        String tooLong = "a".repeat(TagNames.NAME_MAX_LENGTH + 1);

        // when
        for (String name : List.of("", tooLong)) {
            String body = nameBody(name);
            MvcResult result = perform(postTag(owner, body));

            // then
            JsonNode response = bodyJson(result);
            JsonNode errors = response.path("errors");
            String pointer = errors.get(0).path("pointer").asString();
            assertThat(statusOf(result)).as("name %s", name).isEqualTo(400);
            assertThat(pointer).as("name %s", name).isEqualTo("/name");
        }
    }

    @Test
    void rejectsADuplicateNameRegardlessOfCase() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        tagOf(owner, "Praca");

        // when
        String body = nameBody("praca");
        MvcResult result = perform(postTag(owner, body));

        // then
        JsonNode response = bodyJson(result);
        String code = response.path("code").asString();
        assertThat(statusOf(result)).isEqualTo(409);
        assertThat(code).isEqualTo(TagError.TAG_NAME_TAKEN.getCode());
    }

    @Test
    void twoParallelPostsWithTheSameNameCreateExactlyOneTag() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        String body = nameBody("Praca");
        CountDownLatch ready = new CountDownLatch(TWO_CALLERS);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(TWO_CALLERS);
        try {
            Callable<Integer> post = postOnce(owner, body, ready, start);
            Future<Integer> first = executor.submit(post);
            Future<Integer> second = executor.submit(post);
            // when
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            int firstStatus = first.get(WAIT_SECONDS, TimeUnit.SECONDS);
            int secondStatus = second.get(WAIT_SECONDS, TimeUnit.SECONDS);
            // then
            assertThat(List.of(firstStatus, secondStatus)).containsExactlyInAnyOrder(201, 409);
            assertThat(tagCount(owner)).isEqualTo(1);
        } finally {
            executor.shutdownNow();
        }
    }

    @Test
    void acceptsNoColorAndAPaletteColor() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        String paletteColor = "{\"name\":\"Kolor\",\"color\":\"BLUE\"}";
        String noColorBody = nameBody("Bez koloru");

        // when
        MvcResult withoutColor = perform(postTag(owner, noColorBody));
        MvcResult colored = perform(postTag(owner, paletteColor));

        // then
        JsonNode noColor = bodyJson(withoutColor);
        JsonNode blue = bodyJson(colored);
        boolean noColorValue = noColor.path("color").isNull();
        String blueValue = blue.path("color").asString();
        assertThat(statusOf(withoutColor)).isEqualTo(201);
        assertThat(noColorValue).isTrue();
        assertThat(statusOf(colored)).isEqualTo(201);
        assertThat(blueValue).isEqualTo("BLUE");
    }

    @Test
    void rejectsAColorOutsideThePalette() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        String hexColor = "{\"name\":\"Hex\",\"color\":\"#FF0000\"}";
        String unknownColor = "{\"name\":\"Nieznany\",\"color\":\"MAGENTA\"}";

        // when
        MvcResult hex = perform(postTag(owner, hexColor));
        MvcResult unknown = perform(postTag(owner, unknownColor));

        // then
        assertThat(statusOf(hex)).isEqualTo(400);
        assertThat(statusOf(unknown)).isEqualTo(400);
    }

    @Test
    void renamingKeepsTheId() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        String body = "{\"name\":\"Projekty\",\"color\":\"BLUE\"}";

        // when
        UUID tagId = tag.id();
        MvcResult result = perform(putTag(owner, tagId, body));

        // then
        JsonNode response = bodyJson(result);
        String responseId = response.path("id").asString();
        String responseName = response.path("name").asString();
        String responseColor = response.path("color").asString();
        String expectedId = tag.id().toString();
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(responseId).isEqualTo(expectedId);
        assertThat(responseName).isEqualTo("Projekty");
        assertThat(responseColor).isEqualTo("BLUE");
    }

    @Test
    void renamingOnlyTheLetterCaseOfTheOwnNameIsAllowed() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");

        // when
        UUID tagId = tag.id();
        String body = nameBody("pRACA");
        MvcResult result = perform(putTag(owner, tagId, body));

        // then
        JsonNode response = bodyJson(result);
        String responseId = response.path("id").asString();
        String responseName = response.path("name").asString();
        String expectedId = tag.id().toString();
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(responseId).isEqualTo(expectedId);
        assertThat(responseName).isEqualTo("pRACA");
    }

    @Test
    void countsTheNameInCodePointsLikeTheDatabaseColumn() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        String emoji = new String(Character.toChars(0x1F600));
        String atLimit = emoji.repeat(TagNames.NAME_MAX_LENGTH);
        String overLimit = emoji.repeat(TagNames.NAME_MAX_LENGTH + 1);

        // when
        MockHttpServletRequestBuilder atLimitRequest = postTag(owner, nameBody(atLimit));
        MockHttpServletRequestBuilder overLimitRequest = postTag(owner, nameBody(overLimit));
        MvcResult accepted = perform(atLimitRequest);
        MvcResult rejected = perform(overLimitRequest);

        // then
        String pointer =
                bodyJson(rejected).path("errors").path(0).path("pointer").asString();
        assertThat(statusOf(accepted)).isEqualTo(201);
        assertThat(statusOf(rejected)).isEqualTo(400);
        assertThat(pointer).isEqualTo("/name");
    }

    @Test
    void acceptsAFullLengthNameWhoseLowerCaseKeyGrows() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        String name = "\u0130".repeat(TagNames.NAME_MAX_LENGTH);

        // when
        MockHttpServletRequestBuilder request = postTag(owner, nameBody(name));
        MvcResult result = perform(request);

        // then
        JsonNode response = bodyJson(result);
        String id = response.path("id").asString();
        String storedName = response.path("name").asString();
        UUID tagId = UUID.fromString(id);
        Long keyLength = jdbc().sql("select length(normalized_name) from tag where id = ?")
                .param(tagId)
                .query(Long.class)
                .single();
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(storedName).isEqualTo(name);
        assertThat(keyLength).isEqualTo(2L * TagNames.NAME_MAX_LENGTH);
    }

    @Test
    void renamingToOneAlreadyUsedNameIsAConflict() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        Tag first = tagOf(owner, "Praca");
        tagOf(owner, "Dom");

        // when
        UUID tagId = first.id();
        String body = nameBody("dom");
        MvcResult result = perform(putTag(owner, tagId, body));

        // then
        JsonNode response = bodyJson(result);
        Tag unchanged = tagService().find(owner.id(), tagId).orElseThrow();
        String code = response.path("code").asString();
        assertThat(statusOf(result)).isEqualTo(409);
        assertThat(code).isEqualTo(TagError.TAG_NAME_TAKEN.getCode());
        assertThat(unchanged.name()).isEqualTo("Praca");
    }

    @Test
    void listsTagsSortedByLowerCaseName() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        tagOf(owner, "Zebra");
        tagOf(owner, "apple");
        tagOf(owner, "Mango");
        MockHttpServletRequestBuilder listRequest =
                get(TAGS_PATH).param("size", "100").with(login(owner));

        // when
        MvcResult result = perform(listRequest);

        // then
        JsonNode items = bodyJson(result).path("items");
        List<String> names = new ArrayList<>();
        items.forEach(item -> {
            String name = item.path("name").asString();
            names.add(name);
        });
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(names).containsExactly("apple", "Mango", "Zebra");
    }

    @Test
    void deletingATagAnswersNoContentAndThenNotFound() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Dom");

        // when
        UUID tagId = tag.id();
        MvcResult deleted = perform(deleteTag(owner, tagId));
        MvcResult readAfterDelete = perform(getTag(owner, tagId));
        MvcResult secondDelete = perform(deleteTag(owner, tagId));

        // then
        assertThat(statusOf(deleted)).isEqualTo(204);
        assertThat(statusOf(readAfterDelete)).isEqualTo(404);
        assertThat(statusOf(secondDelete)).isEqualTo(404);
    }

    @Test
    void anUpdateAndADeleteOfTheSameTagWaitForThePersonLock() throws Exception {
        // given
        Person owner = person("tag-lock-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Dom");
        String body = nameBody("Nowa");
        MockHttpServletRequestBuilder updateRequest = putTag(owner, tag.id(), body);
        MockHttpServletRequestBuilder deleteRequest = deleteTag(owner, tag.id());
        ExecutorService executor = Executors.newFixedThreadPool(3);
        CountDownLatch locked = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        TransactionTemplate transaction = transaction();
        try {
            Future<Void> holder = executor.submit(() -> {
                transaction.executeWithoutResult(status -> {
                    bean(PersonService.class).lock(owner.id());
                    locked.countDown();
                    await(release);
                });
                return null;
            });
            assertThat(locked.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();

            // when
            Future<Integer> update = executor.submit(() -> statusOf(perform(updateRequest)));
            Future<Integer> deletion = executor.submit(() -> statusOf(perform(deleteRequest)));
            awaitBlockedDatabaseLocks(TWO_CALLERS);
            boolean updateFinished = update.isDone();
            boolean deletionFinished = deletion.isDone();
            release.countDown();
            int updateStatus = update.get(WAIT_SECONDS, TimeUnit.SECONDS);
            int deletionStatus = deletion.get(WAIT_SECONDS, TimeUnit.SECONDS);
            holder.get(WAIT_SECONDS, TimeUnit.SECONDS);

            // then
            assertThat(updateFinished).isFalse();
            assertThat(deletionFinished).isFalse();
            assertThat(updateStatus).isIn(200, 404);
            assertThat(deletionStatus).isIn(204, 404);
            assertThat(updateStatus).isNotEqualTo(500);
            assertThat(deletionStatus).isNotEqualTo(500);
        } finally {
            release.countDown();
            executor.shutdownNow();
        }
    }

    @Test
    void anotherPersonsTagAnswersNotFoundOnEveryOperation() throws Exception {
        // given
        Person owner = person("tag-owner-" + UUID.randomUUID());
        Person other = person("tag-other-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Dom");
        String body = nameBody("Przejety");

        // when
        UUID tagId = tag.id();
        MvcResult read = perform(getTag(other, tagId));
        MvcResult update = perform(putTag(other, tagId, body));
        MvcResult delete = perform(deleteTag(other, tagId));

        // then
        boolean stored = tagService().find(owner.id(), tagId).isPresent();
        assertThat(statusOf(read)).isEqualTo(404);
        assertThat(statusOf(update)).isEqualTo(404);
        assertThat(statusOf(delete)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    @Test
    void twoPeopleMayUseTheSameName() throws Exception {
        // given
        Person owner = person("tag-owner-" + UUID.randomUUID());
        Person other = person("tag-other-" + UUID.randomUUID());
        tagOf(owner, "Praca");

        // when
        String body = nameBody("Praca");
        MvcResult result = perform(postTag(other, body));

        // then
        assertThat(statusOf(result)).isEqualTo(201);
    }

    @Test
    void theOwnershipGateSeesOnlyTheOwnersTags() {
        // given
        Person owner = person("tag-owner-" + UUID.randomUUID());
        Person other = person("tag-other-" + UUID.randomUUID());
        Tag own = tagOf(owner, "Wlasny");
        Tag foreign = tagOf(other, "Cudzy");
        TagService tags = tagService();
        PersonId ownerId = owner.id();
        UUID ownId = own.id();
        UUID foreignId = foreign.id();
        List<UUID> mixed = List.of(ownId, foreignId);
        List<UUID> duplicated = List.of(ownId, ownId);
        List<UUID> foreignOnly = List.of(foreignId);

        // when
        List<Tag> found = tags.findAll(ownerId, mixed);
        List<Tag> none = tags.findAll(ownerId, List.of());

        // then
        assertThat(found).extracting(Tag::id).containsExactly(ownId);
        assertThat(none).isEmpty();
        assertThatCode(() -> tags.requireOwned(ownerId, duplicated)).doesNotThrowAnyException();
        assertThatCode(() -> tags.requireOwned(ownerId, List.of())).doesNotThrowAnyException();
        assertThatThrownBy(() -> tags.requireOwned(ownerId, foreignOnly))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(TagError.TAG_NOT_FOUND));
        assertThatThrownBy(() -> tags.requireOwned(ownerId, mixed))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(TagError.TAG_NOT_FOUND));
    }

    private Callable<Integer> postOnce(Person owner, String body, CountDownLatch ready, CountDownLatch start) {
        return () -> {
            ready.countDown();
            start.await();
            MvcResult result = perform(postTag(owner, body));
            return statusOf(result);
        };
    }

    private MockHttpServletRequestBuilder postTag(Person owner, String body) {
        return post(TAGS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder putTag(Person owner, UUID id, String body) {
        String path = TAG_PATH.replace("{id}", id.toString());
        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder getTag(Person owner, UUID id) {
        String path = TAG_PATH.replace("{id}", id.toString());
        return get(path).with(login(owner));
    }

    private MockHttpServletRequestBuilder deleteTag(Person owner, UUID id) {
        String path = TAG_PATH.replace("{id}", id.toString());
        return delete(path).with(login(owner)).with(csrf());
    }

    private Tag tagOf(Person owner, String name) {
        return tagService().create(owner.id(), new TagDraft(name, null));
    }

    private TagService tagService() {
        return bean(TagService.class);
    }

    private TransactionTemplate transaction() {
        return new TransactionTemplate(bean(PlatformTransactionManager.class));
    }

    private void awaitBlockedDatabaseLocks(int expected) {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(LOCK_WAIT_SECONDS);
        while (!hasBlockedDatabaseLocks(expected)) {
            assertThat(System.nanoTime())
                    .as("the tag writes never waited for the person lock")
                    .isLessThan(deadline);
            pause();
        }
    }

    private boolean hasBlockedDatabaseLocks(int expected) {
        Long waiting = jdbc().sql("select count(*) from pg_locks where not granted")
                .query(Long.class)
                .single();
        return waiting >= expected;
    }

    private static void pause() {
        try {
            TimeUnit.MILLISECONDS.sleep(LOCK_POLL_MILLIS);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while waiting for the database lock.", exception);
        }
    }

    private static void await(CountDownLatch latch) {
        try {
            if (!latch.await(WAIT_SECONDS, TimeUnit.SECONDS)) {
                throw new IllegalStateException("Timed out waiting for the test latch.");
            }
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while waiting for the test latch.", exception);
        }
    }

    private long tagCount(Person owner) {
        UUID ownerId = owner.id().value();
        return jdbc().sql("select count(*) from tag where person_id = ?")
                .param(ownerId)
                .query(Long.class)
                .single();
    }

    private static String nameBody(String name) throws Exception {
        return MAPPER.writeValueAsString(Map.of("name", name));
    }

    private static JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }
}
