package dev.velma.tags;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.PageQuery;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TagUsageIntegrationTest extends SecurityIntegrationTest {

    private static final int MANY_TAGS = 12;

    private static final String TAGS_PATH = "/api/v1/tags";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @TestConfiguration(proxyBeanMethods = false)
    static class UsageConfiguration {

        @Bean
        MutableTagUsage firstUsage() {
            return new MutableTagUsage();
        }

        @Bean
        MutableTagUsage secondUsage() {
            return new MutableTagUsage();
        }
    }

    @AfterEach
    void stopFailingUsages() {
        firstUsage().stopFailing();
        secondUsage().stopFailing();
    }

    @Test
    void usageIsSummedAcrossImplementationsAndZeroWithoutUses() {
        // given
        TagService tags = bean(TagService.class);
        PersonId owner = new PersonId(UUID.randomUUID());
        Tag used = tags.create(owner, new TagDraft("used", null));
        Tag unused = tags.create(owner, new TagDraft("unused", null));
        firstUsage().put(used.id(), 2);
        secondUsage().put(used.id(), 3);

        // when
        Tag found = tags.find(owner, used.id()).orElseThrow();
        Tag empty = tags.find(owner, unused.id()).orElseThrow();

        // then
        assertThat(found.usageCount()).isEqualTo(5);
        assertThat(empty.usageCount()).isZero();
    }

    @Test
    void findAllReportsTheSummedUsageFromOneCallPerImplementationWithTheFullSetOfIds() {
        // given
        TagService tags = bean(TagService.class);
        PersonId owner = new PersonId(UUID.randomUUID());
        Tag first = tags.create(owner, new TagDraft("first", null));
        Tag second = tags.create(owner, new TagDraft("second", null));
        firstUsage().put(first.id(), 2);
        secondUsage().put(first.id(), 3);
        firstUsage().put(second.id(), 4);
        UUID firstId = first.id();
        UUID secondId = second.id();
        List<UUID> requested = List.of(firstId, secondId);
        resetCalls();

        // when
        List<Tag> found = tags.findAll(owner, requested);

        // then
        Map<UUID, Long> counts = found.stream().collect(Collectors.toMap(Tag::id, Tag::usageCount));
        assertThat(counts).containsEntry(firstId, 5L).containsEntry(secondId, 4L);
        assertSingleCallWith(firstUsage(), requested);
        assertSingleCallWith(secondUsage(), requested);
    }

    @Test
    void listingCallsEachUsageCounterOnceWithTheFullSetOfIds() {
        // given
        TagService tags = bean(TagService.class);
        PersonId owner = new PersonId(UUID.randomUUID());
        List<UUID> ids = new ArrayList<>();
        for (int index = 0; index < MANY_TAGS; index++) {
            UUID createdId =
                    tags.create(owner, new TagDraft("tag-" + index, null)).id();
            ids.add(createdId);
        }
        resetCalls();

        // when
        tags.list(owner, new PageQuery(null, PageQuery.MAX_SIZE, null));

        // then
        assertSingleCallWith(firstUsage(), ids);
        assertSingleCallWith(secondUsage(), ids);
    }

    @Test
    void creatingATagAnswersCreatedWithoutCallingTheUsageCounters() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        failUsages();
        resetCalls();

        // when
        MockHttpServletRequestBuilder request = post(TAGS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Praca\"}");
        MvcResult result = perform(request);

        // then
        JsonNode response = MAPPER.readTree(bodyOf(result));
        String responseId = response.path("id").asString();
        UUID id = UUID.fromString(responseId);
        long usageCount = response.path("usageCount").asLong();
        Long stored = jdbc().sql("select count(*) from tag where id = ?")
                .param(id)
                .query(Long.class)
                .single();
        List<List<UUID>> firstCalls = firstUsage().calls();
        List<List<UUID>> secondCalls = secondUsage().calls();
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(usageCount).isZero();
        assertThat(stored).isEqualTo(1L);
        assertThat(firstCalls).isEmpty();
        assertThat(secondCalls).isEmpty();
    }

    @Test
    void renamingFailsBeforeTheWriteWhenACounterThrows() throws Exception {
        // given
        Person owner = person("tag-" + UUID.randomUUID());
        Tag tag = bean(TagService.class).create(owner.id(), new TagDraft("Praca", null));
        failUsages();

        // when
        MockHttpServletRequestBuilder request = put(TAGS_PATH + "/" + tag.id())
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Projekty\"}");
        MvcResult result = perform(request);

        // then
        String stored = jdbc().sql("select name from tag where id = ?")
                .param(tag.id())
                .query(String.class)
                .single();
        assertThat(statusOf(result)).isEqualTo(500);
        assertThat(stored).isEqualTo("Praca");
    }

    @Test
    void listingRunsTheSameNumberOfQueriesForOneAndManyTags() {
        // given
        TagService tags = bean(TagService.class);
        PersonId owner = new PersonId(UUID.randomUUID());
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        tags.create(owner, new TagDraft("one", null));
        counting.reset();
        tags.list(owner, new PageQuery(null, PageQuery.MAX_SIZE, null));
        int oneTag = counting.selectCount();
        for (int index = 0; index < MANY_TAGS; index++) {
            tags.create(owner, new TagDraft("tag-" + index, null));
        }
        counting.reset();

        // when
        tags.list(owner, new PageQuery(null, PageQuery.MAX_SIZE, null));
        int manyTags = counting.selectCount();

        // then
        assertThat(manyTags).isEqualTo(oneTag).isGreaterThan(0);
    }

    private MutableTagUsage firstUsage() {
        return applicationContext().getBean("firstUsage", MutableTagUsage.class);
    }

    private MutableTagUsage secondUsage() {
        return applicationContext().getBean("secondUsage", MutableTagUsage.class);
    }

    private void resetCalls() {
        firstUsage().resetCalls();
        secondUsage().resetCalls();
    }

    private void failUsages() {
        firstUsage().fail();
        secondUsage().fail();
    }

    private void assertSingleCallWith(MutableTagUsage usage, List<UUID> ids) {
        List<List<UUID>> recorded = usage.calls();
        assertThat(recorded).hasSize(1);
        assertThat(recorded.get(0)).containsExactlyInAnyOrderElementsOf(ids);
    }

    static final class MutableTagUsage implements TagUsage {

        private final Map<UUID, Long> counts = new ConcurrentHashMap<>();

        private final List<List<UUID>> calls = Collections.synchronizedList(new ArrayList<>());

        private volatile boolean failing;

        @Override
        public Map<UUID, Long> usageCounts(PersonId person, Collection<UUID> tagIds) {
            calls.add(List.copyOf(tagIds));
            if (failing) {
                throw new IllegalStateException("The usage counter is unavailable.");
            }
            Map<UUID, Long> result = new HashMap<>();
            for (UUID tagId : tagIds) {
                Long count = counts.get(tagId);
                if (count != null) {
                    result.put(tagId, count);
                }
            }
            return result;
        }

        void put(UUID tagId, long count) {
            counts.put(tagId, count);
        }

        List<List<UUID>> calls() {
            synchronized (calls) {
                return List.copyOf(calls);
            }
        }

        void resetCalls() {
            calls.clear();
        }

        void fail() {
            failing = true;
        }

        void stopFailing() {
            failing = false;
        }
    }
}
