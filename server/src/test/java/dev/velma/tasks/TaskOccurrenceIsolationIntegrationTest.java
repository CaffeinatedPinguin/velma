package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TaskOccurrenceIsolationIntegrationTest extends SecurityIntegrationTest {

    private static final String OCCURRENCES_PATH = "/api/v1/tasks/occurrences";

    private static final LocalDate FROM = LocalDate.of(2025, 7, 1);

    private static final LocalDate TO = LocalDate.of(2025, 7, 3);

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void theOccurrenceListingReturnsOnlyTheCallersSeries() throws Exception {
        // given
        Person owner = person("occurrence-owner-" + UUID.randomUUID());
        Person other = person("occurrence-other-" + UUID.randomUUID());
        Task ownerTask = dailyTaskOf(owner, "Właściciel");
        Task otherTask = dailyTaskOf(other, "Inna osoba");
        String ownerTaskId = ownerTask.id().toString();
        String otherTaskId = otherTask.id().toString();

        // when
        MockHttpServletRequestBuilder otherRequest = occurrencesRequest(other);
        MockHttpServletRequestBuilder ownerRequest = occurrencesRequest(owner);
        MvcResult otherResult = perform(otherRequest);
        MvcResult ownerResult = perform(ownerRequest);

        // then
        assertThat(statusOf(otherResult)).isEqualTo(200);
        JsonNode otherOccurrences = MAPPER.readTree(bodyOf(otherResult));
        Set<String> otherTaskIds = new LinkedHashSet<>();
        for (JsonNode occurrence : otherOccurrences) {
            String taskId = occurrence.path("taskId").asString();
            otherTaskIds.add(taskId);
        }

        assertThat(otherTaskIds).containsExactly(otherTaskId);
        assertThat(otherOccurrences.size()).isEqualTo(3);
        JsonNode ownerOccurrences = MAPPER.readTree(bodyOf(ownerResult));
        Set<String> ownerTaskIds = new LinkedHashSet<>();
        for (JsonNode occurrence : ownerOccurrences) {
            String taskId = occurrence.path("taskId").asString();
            ownerTaskIds.add(taskId);
        }

        assertThat(ownerTaskIds).containsExactly(ownerTaskId);
        assertThat(statusOf(ownerResult)).isEqualTo(200);
    }

    private MockHttpServletRequestBuilder occurrencesRequest(Person person) {
        return get(OCCURRENCES_PATH)
                .param("from", FROM.toString())
                .param("to", TO.toString())
                .with(login(person));
    }

    private Task dailyTaskOf(Person owner, String title) {
        TaskDraft draft = new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), FROM, null, null, null, null, Recurrence.DAILY, null);

        return bean(TaskService.class).create(owner.id(), draft);
    }
}
