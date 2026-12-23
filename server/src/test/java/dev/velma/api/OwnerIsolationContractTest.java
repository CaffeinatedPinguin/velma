package dev.velma.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import dev.velma.files.FileService;
import dev.velma.files.FileUpload;
import dev.velma.files.StoredFile;
import dev.velma.identity.LocalAccount;
import dev.velma.identity.Person;
import dev.velma.identity.PersonService;
import dev.velma.notes.Note;
import dev.velma.notes.NoteAttachment;
import dev.velma.notes.NoteAttachmentService;
import dev.velma.notes.NoteDraft;
import dev.velma.notes.NoteList;
import dev.velma.notes.NoteListDraft;
import dev.velma.notes.NoteListService;
import dev.velma.notes.NoteService;
import dev.velma.payments.OccurrenceDraft;
import dev.velma.payments.OccurrenceService;
import dev.velma.payments.PaymentAttachment;
import dev.velma.payments.PaymentAttachmentService;
import dev.velma.payments.PaymentMethod;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.payments.PaymentMethodService;
import dev.velma.payments.PaymentMethodType;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.PaymentService;
import dev.velma.payments.PaymentServiceCatalog;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.PaymentServiceView;
import dev.velma.payments.ProviderDetails;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.ServiceType;
import dev.velma.payments.SettleCommand;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.security.session.UserSessions;
import dev.velma.tags.Tag;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.tasks.KanbanColumn;
import dev.velma.tasks.KanbanColumnDraft;
import dev.velma.tasks.KanbanColumnService;
import dev.velma.tasks.OccurrenceStatus;
import dev.velma.tasks.Recurrence;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskAttachment;
import dev.velma.tasks.TaskAttachmentService;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskList;
import dev.velma.tasks.TaskListDraft;
import dev.velma.tasks.TaskListService;
import dev.velma.tasks.TaskOccurrenceService;
import dev.velma.tasks.TaskPriority;
import dev.velma.tasks.TaskService;
import dev.velma.testsupport.ContractFile;
import dev.velma.testsupport.ContractOperations;
import dev.velma.testsupport.ContractOperations.ContractOperation;
import dev.velma.testsupport.ContractRequests;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.tokens.ApiTokenService;
import dev.velma.tokens.CreatedApiToken;
import dev.velma.tokens.TokenScope;
import dev.velma.web.CommonError;
import dev.velma.web.PageQuery;
import dev.velma.web.PublicEndpoint;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.session.Session;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.method.HandlerMethod;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/**
 * The contract-driven owner isolation test: every operation that is not public must answer 401
 * without a session, every public operation must pass the chain anonymously, and every operation
 * with a path variable must declare how another person sees 404. The notification-settings
 * operations have no path variable: they always act on the authenticated person, so the first rule
 * covers them without a fixture (ADR 0013).
 */
@org.junit.jupiter.api.Tag("guard")
class OwnerIsolationContractTest extends SecurityIntegrationTest {

    private static final int BCRYPT_COST = 12;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final LocalDate ANCHOR = LocalDate.of(2025, 7, 1);

    private static final Set<String> WRITE_METHODS = Set.of("post", "put", "patch", "delete");

    private static final Pattern PATH_VARIABLE = Pattern.compile("\\{[^}]+}");

    /** One fixture per operation with a path variable; a missing entry fails the test by operationId. */
    private final Map<String, IsolationFixture> fixtures = Map.ofEntries(
            Map.entry("resetLocalPassword", this::resetLocalPassword),
            Map.entry("revokeMySession", this::revokeMySession),
            Map.entry("revokeApiToken", this::revokeApiToken),
            Map.entry("downloadFile", this::downloadFile),
            Map.entry("getTag", this::getTag),
            Map.entry("updateTag", this::updateTag),
            Map.entry("deleteTag", this::deleteTag),
            Map.entry("getPaymentMethod", this::getPaymentMethod),
            Map.entry("updatePaymentMethod", this::updatePaymentMethod),
            Map.entry("deletePaymentMethod", this::deletePaymentMethod),
            Map.entry("getPaymentService", this::getPaymentService),
            Map.entry("updatePaymentService", this::updatePaymentService),
            Map.entry("deletePaymentService", this::deletePaymentService),
            Map.entry("changePaymentServiceSchedule", this::changePaymentServiceSchedule),
            Map.entry("renewPaymentService", this::renewPaymentService),
            Map.entry("getPaymentServiceOccurrences", this::getPaymentServiceOccurrences),
            Map.entry("createPaymentServiceOccurrence", this::createPaymentServiceOccurrence),
            Map.entry("getPaymentOccurrence", this::getPaymentOccurrence),
            Map.entry("uploadPaymentServiceAttachment", this::uploadPaymentServiceAttachment),
            Map.entry("listPaymentServiceAttachments", this::listPaymentServiceAttachments),
            Map.entry("deletePaymentServiceAttachment", this::deletePaymentServiceAttachment),
            Map.entry("uploadPaymentOccurrenceAttachment", this::uploadPaymentOccurrenceAttachment),
            Map.entry("listPaymentOccurrenceAttachments", this::listPaymentOccurrenceAttachments),
            Map.entry("deletePaymentOccurrenceAttachment", this::deletePaymentOccurrenceAttachment),
            Map.entry("remindPaymentOccurrence", this::remindPaymentOccurrence),
            Map.entry("cancelPaymentOccurrenceReminder", this::cancelPaymentOccurrenceReminder),
            Map.entry("correctPaymentOccurrence", this::correctPaymentOccurrence),
            Map.entry("deletePaymentOccurrence", this::deletePaymentOccurrence),
            Map.entry("settlePaymentOccurrence", this::settlePaymentOccurrence),
            Map.entry("reopenPaymentOccurrence", this::reopenPaymentOccurrence),
            Map.entry("getTaskList", this::getTaskList),
            Map.entry("updateTaskList", this::updateTaskList),
            Map.entry("archiveTaskList", this::archiveTaskList),
            Map.entry("deleteTaskList", this::deleteTaskList),
            Map.entry("moveTaskList", this::moveTaskList),
            Map.entry("getTask", this::getTask),
            Map.entry("updateTask", this::updateTask),
            Map.entry("deleteTask", this::deleteTask),
            Map.entry("getKanbanColumns", this::getKanbanColumns),
            Map.entry("createKanbanColumn", this::createKanbanColumn),
            Map.entry("updateKanbanColumn", this::updateKanbanColumn),
            Map.entry("deleteKanbanColumn", this::deleteKanbanColumn),
            Map.entry("moveKanbanColumn", this::moveKanbanColumn),
            Map.entry("moveKanbanCard", this::moveKanbanCard),
            Map.entry("moveTaskPosition", this::moveTaskPosition),
            Map.entry("setTaskOccurrenceStatus", this::setTaskOccurrenceStatus),
            Map.entry("clearTaskOccurrenceStatus", this::clearTaskOccurrenceStatus),
            Map.entry("completeTask", this::completeTask),
            Map.entry("reopenTask", this::reopenTask),
            Map.entry("archiveTask", this::archiveTask),
            Map.entry("restoreTask", this::restoreTask),
            Map.entry("uploadTaskAttachment", this::uploadTaskAttachment),
            Map.entry("listTaskAttachments", this::listTaskAttachments),
            Map.entry("deleteTaskAttachment", this::deleteTaskAttachment),
            Map.entry("getNote", this::getNote),
            Map.entry("updateNote", this::updateNote),
            Map.entry("patchNoteFlags", this::patchNoteFlags),
            Map.entry("appendNote", this::appendNote),
            Map.entry("deleteNote", this::deleteNote),
            Map.entry("moveNoteToList", this::moveNoteToList),
            Map.entry("uploadNoteAttachment", this::uploadNoteAttachment),
            Map.entry("listNoteAttachments", this::listNoteAttachments),
            Map.entry("deleteNoteAttachment", this::deleteNoteAttachment),
            Map.entry("getNoteList", this::getNoteList),
            Map.entry("updateNoteList", this::updateNoteList),
            Map.entry("deleteNoteList", this::deleteNoteList),
            Map.entry("moveNoteList", this::moveNoteList));

    @Test
    void everyOperationRejectsAnUnauthenticatedCaller() throws Exception {
        // given
        List<ContractOperation> operations = operations();
        Map<String, HandlerMethod> handlers = ContractOperations.handlerMethods(applicationContext());

        // when
        // then
        for (ContractOperation operation : operations) {
            String key = ContractOperations.operationKey(operation.method(), operation.path());
            HandlerMethod handler = handlers.get(key);
            if (handler != null && handler.hasMethodAnnotation(PublicEndpoint.class)) {
                continue;
            }

            MvcResult result = perform(requestFor(operation));
            int status = statusOf(result);
            assertThat(status).as(operation.operationId()).isEqualTo(401);
        }
    }

    @Test
    void everyPublicOperationIsNotRejectedAsUnauthenticated() throws Exception {
        // given
        List<ContractOperation> operations = operations();
        Map<String, HandlerMethod> handlers = ContractOperations.handlerMethods(applicationContext());

        // when
        // then
        for (ContractOperation operation : operations) {
            String key = ContractOperations.operationKey(operation.method(), operation.path());
            HandlerMethod handler = handlers.get(key);
            if (handler == null || !handler.hasMethodAnnotation(PublicEndpoint.class)) {
                continue;
            }

            MvcResult result = perform(ContractRequests.anonymous(operation));
            assertThat(isUnauthenticatedRejection(result))
                    .as("%s is @PublicEndpoint but the chain rejects an anonymous call", operation.operationId())
                    .isFalse();
        }
    }

    @Test
    void everyOperationWithAPathVariableHasAnIsolationFixture() throws Exception {
        // when
        List<ContractOperation> pathOperations = operations().stream()
                .filter(operation -> hasPathVariable(operation.path()))
                .toList();

        // then
        for (ContractOperation operation : pathOperations) {
            assertThat(fixtures)
                    .as("operation %s needs an isolation fixture", operation.operationId())
                    .containsKey(operation.operationId());
        }

        for (ContractOperation operation : pathOperations) {
            String operationId = operation.operationId();
            IsolationFixture fixture = Objects.requireNonNull(fixtures.get(operationId));
            fixture.verify(operation);
        }
    }

    private void resetLocalPassword(ContractOperation operation) throws Exception {
        // given
        Person other = person("unprivileged-" + UUID.randomUUID());
        PersonService persons = bean(PersonService.class);
        String passwordHash = new BCryptPasswordEncoder(BCRYPT_COST).encode("reset target password");
        LocalAccount target = persons.createLocalAccount("reset-target-" + UUID.randomUUID(), passwordHash);
        UUID accountId = target.accountId();
        String path = operation.path().replace("{id}", accountId.toString());
        MockHttpServletRequestBuilder reset = request(HttpMethod.POST, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"temporaryPassword":"a temporary password"}
                        """);

        try {
            // when
            MvcResult result = perform(reset);
            LocalAccount unchanged = persons.findLocalAccount(accountId).orElseThrow();

            // then
            assertThat(statusOf(result)).isEqualTo(403);
            assertThat(unchanged).isEqualTo(target);
        } finally {
            jdbc().sql("DELETE FROM local_account WHERE id = ?")
                    .param(accountId)
                    .update();
        }
    }

    private void revokeMySession(ContractOperation operation) throws Exception {
        // given
        Person owner = person("session-owner-" + UUID.randomUUID());
        Person other = person("session-other-" + UUID.randomUUID());
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        Session session = createSession(repository, owner);
        String sessionId = session.getId();
        String opaqueId = UserSessions.opaqueId(sessionId);
        String path = operation.path().replace("{id}", opaqueId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(repository.findById(sessionId)).isNotNull();
    }

    private void revokeApiToken(ContractOperation operation) throws Exception {
        // given
        Person owner = person("api-token-owner-" + UUID.randomUUID());
        Person other = person("api-token-other-" + UUID.randomUUID());
        CreatedApiToken token = bean(ApiTokenService.class).create(owner.id(), "contract", TokenScope.READ, null);
        UUID tokenId = token.apiToken().id();
        String tokenIdText = tokenId.toString();
        String path = operation.path().replace("{id}", tokenIdText);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        Long active = jdbc().sql("select count(*) from api_token where id = ? and revoked_at is null")
                .param(tokenId)
                .query(Long.class)
                .single();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(active).isEqualTo(1L);
    }

    private void downloadFile(ContractOperation operation) throws Exception {
        // given
        Person owner = person("file-owner-" + UUID.randomUUID());
        Person other = person("file-other-" + UUID.randomUUID());
        FileService files = bean(FileService.class);
        byte[] content = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
        FileUpload upload = new FileUpload("scan.png", new ByteArrayInputStream(content));
        StoredFile file = files.attach(owner.id(), upload, linked -> {});
        String fileId = file.id().toString();
        String path = operation.path().replace("{fileId}", fileId);
        MockHttpServletRequestBuilder download = get(path).with(login(other));

        // when
        MvcResult result = perform(download);

        // then
        boolean stored = files.find(owner.id(), file.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    private void getTag(ContractOperation operation) throws Exception {
        // given
        Person owner = person("tag-owner-" + UUID.randomUUID());
        Person other = person("tag-other-" + UUID.randomUUID());
        Tag tag = tagOf(owner);
        String tagId = tag.id().toString();
        String path = operation.path().replace("{id}", tagId);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        Tag stillThere = tagService().find(owner.id(), tag.id()).orElseThrow();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stillThere.id()).isEqualTo(tag.id());
    }

    private void updateTag(ContractOperation operation) throws Exception {
        // given
        Person owner = person("tag-owner-" + UUID.randomUUID());
        Person other = person("tag-other-" + UUID.randomUUID());
        Tag tag = tagOf(owner);
        String tagId = tag.id().toString();
        String path = operation.path().replace("{id}", tagId);
        String body = "{\"name\":\"renamed-" + UUID.randomUUID() + "\"}";
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(update);

        // then
        Tag unchanged = tagService().find(owner.id(), tag.id()).orElseThrow();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.name()).isEqualTo(tag.name());
    }

    private void deleteTag(ContractOperation operation) throws Exception {
        // given
        Person owner = person("tag-owner-" + UUID.randomUUID());
        Person other = person("tag-other-" + UUID.randomUUID());
        Tag tag = tagOf(owner);
        String tagId = tag.id().toString();
        String path = operation.path().replace("{id}", tagId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored = tagService().find(owner.id(), tag.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    private void getPaymentMethod(ContractOperation operation) throws Exception {
        // given
        Person owner = person("method-owner-" + UUID.randomUUID());
        Person other = person("method-other-" + UUID.randomUUID());
        PaymentMethod method = paymentMethodOf(owner);
        String methodId = method.id().toString();
        String path = operation.path().replace("{id}", methodId);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        boolean stillThere =
                paymentMethodService().find(owner.id(), method.id()).isPresent();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stillThere).isTrue();
    }

    private void updatePaymentMethod(ContractOperation operation) throws Exception {
        // given
        Person owner = person("method-owner-" + UUID.randomUUID());
        Person other = person("method-other-" + UUID.randomUUID());
        PaymentMethod method = paymentMethodOf(owner);
        String methodId = method.id().toString();
        String path = operation.path().replace("{id}", methodId);
        String body = "{\"type\":\"CASH\",\"name\":\"renamed-" + UUID.randomUUID() + "\"}";
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(update);

        // then
        PaymentMethod unchanged =
                paymentMethodService().find(owner.id(), method.id()).orElseThrow();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.name()).isEqualTo(method.name());
    }

    private void deletePaymentMethod(ContractOperation operation) throws Exception {
        // given
        Person owner = person("method-owner-" + UUID.randomUUID());
        Person other = person("method-other-" + UUID.randomUUID());
        PaymentMethod method = paymentMethodOf(owner);
        String methodId = method.id().toString();
        String path = operation.path().replace("{id}", methodId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored = paymentMethodService().find(owner.id(), method.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    private void getPaymentService(ContractOperation operation) throws Exception {
        // given
        Person owner = person("service-owner-" + UUID.randomUUID());
        Person other = person("service-other-" + UUID.randomUUID());
        PaymentServiceView service = paymentServiceOf(owner);
        String path = servicePath(operation, service);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        PaymentServiceView stored = storedService(owner, service);
        assertThat(serviceTitleOf(stored)).isEqualTo(serviceTitleOf(service));
    }

    private void updatePaymentService(ContractOperation operation) throws Exception {
        // given
        Person owner = person("service-owner-" + UUID.randomUUID());
        Person other = person("service-other-" + UUID.randomUUID());
        PaymentServiceView service = paymentServiceOf(owner);
        String path = servicePath(operation, service);
        String body = "{\"type\":\"BILL\",\"title\":\"renamed-" + UUID.randomUUID() + "\"}";
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(update);

        // then
        PaymentServiceView stored = storedService(owner, service);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(serviceTitleOf(stored)).isEqualTo(serviceTitleOf(service));
    }

    private void deletePaymentService(ContractOperation operation) throws Exception {
        // given
        Person owner = person("service-owner-" + UUID.randomUUID());
        Person other = person("service-other-" + UUID.randomUUID());
        PaymentServiceView service = paymentServiceOf(owner);
        String path = servicePath(operation, service);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        PaymentServiceView stored = storedService(owner, service);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(serviceIdOf(stored)).isEqualTo(serviceIdOf(service));
    }

    private void changePaymentServiceSchedule(ContractOperation operation) throws Exception {
        // given
        Person owner = person("service-owner-" + UUID.randomUUID());
        Person other = person("service-other-" + UUID.randomUUID());
        PaymentServiceView service = paymentServiceOf(owner);
        String path = servicePath(operation, service);
        String body = "{\"startsOn\":\"2999-01-01\",\"unit\":\"WEEKS\",\"interval\":1," + "\"variant\":\"FIXED_DAY\"}";
        MockHttpServletRequestBuilder change = request(HttpMethod.POST, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(change);

        // then
        PaymentServiceView stored = storedService(owner, service);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(scheduleOf(stored)).isEqualTo(scheduleOf(service));
    }

    private void renewPaymentService(ContractOperation operation) throws Exception {
        // given
        Person owner = person("service-owner-" + UUID.randomUUID());
        Person other = person("service-other-" + UUID.randomUUID());
        PaymentServiceView service = paymentServiceOf(owner);
        String path = servicePath(operation, service);
        String body = "{\"type\":\"BILL\",\"title\":\"renewal\",\"schedule\":{\"anchor\":\"2999-01-01\","
                + "\"unit\":\"MONTHS\",\"interval\":1,\"variant\":\"FIXED_DAY\"}}";

        MockHttpServletRequestBuilder renewal = request(HttpMethod.POST, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(renewal);

        // then
        PaymentServiceView stored = storedService(owner, service);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored.next()).isNull();
        assertThat(endDateOf(stored)).isNull();
    }

    private void getPaymentServiceOccurrences(ContractOperation operation) throws Exception {
        // given
        Person owner = person("service-owner-" + UUID.randomUUID());
        Person other = person("service-other-" + UUID.randomUUID());
        PaymentServiceView service = paymentServiceOf(owner);
        String path = servicePath(operation, service);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        Long generated = jdbc().sql("select count(*) from payment_occurrence where service_id = ?")
                .param(serviceIdOf(service))
                .query(Long.class)
                .single();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(generated).as("another person's read generates nothing").isZero();
    }

    private void createPaymentServiceOccurrence(ContractOperation operation) throws Exception {
        // given
        Person owner = person("service-owner-" + UUID.randomUUID());
        Person other = person("service-other-" + UUID.randomUUID());
        PaymentServiceView service = paymentServiceOf(owner);
        String path = servicePath(operation, service);
        MockHttpServletRequestBuilder creation = request(HttpMethod.POST, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"title\":\"extra\"}");

        // when
        MvcResult result = perform(creation);

        // then
        Long created = jdbc().sql("select count(*) from payment_occurrence where service_id = ?")
                .param(serviceIdOf(service))
                .query(Long.class)
                .single();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(created).as("another person's write adds nothing").isZero();
    }

    private void getPaymentOccurrence(ContractOperation operation) throws Exception {
        // given
        Person owner = person("occurrence-owner-" + UUID.randomUUID());
        Person other = person("occurrence-other-" + UUID.randomUUID());
        PaymentOccurrence occurrence = oneOffPaymentOf(owner);
        String path = occurrencePath(operation, occurrence);

        // when
        var read = get(path).with(login(other));
        MvcResult result = perform(read);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        PaymentOccurrence stored = storedOccurrence(owner, occurrence);
        assertThat(stored.id()).isEqualTo(occurrence.id());
    }

    private void correctPaymentOccurrence(ContractOperation operation) throws Exception {
        // given
        Person owner = person("occurrence-owner-" + UUID.randomUUID());
        Person other = person("occurrence-other-" + UUID.randomUUID());
        PaymentOccurrence occurrence = oneOffPaymentOf(owner);
        String path = occurrencePath(operation, occurrence);
        MockHttpServletRequestBuilder correction = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"amount\":1,\"currency\":\"PLN\"}");

        // when
        MvcResult result = perform(correction);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        PaymentOccurrence stored = storedOccurrence(owner, occurrence);
        assertThat(stored.amount()).isNull();
    }

    private void deletePaymentOccurrence(ContractOperation operation) throws Exception {
        // given
        Person owner = person("occurrence-owner-" + UUID.randomUUID());
        Person other = person("occurrence-other-" + UUID.randomUUID());
        PaymentOccurrence occurrence = oneOffPaymentOf(owner);
        String path = occurrencePath(operation, occurrence);

        // when
        var deletion = request(HttpMethod.DELETE, path).with(login(other)).with(csrf());
        MvcResult result = perform(deletion);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        PaymentOccurrence stored = storedOccurrence(owner, occurrence);
        assertThat(stored.id()).isEqualTo(occurrence.id());
    }

    private void settlePaymentOccurrence(ContractOperation operation) throws Exception {
        // given
        Person owner = person("occurrence-owner-" + UUID.randomUUID());
        Person other = person("occurrence-other-" + UUID.randomUUID());
        PaymentOccurrence occurrence = oneOffPaymentOf(owner);
        String path = occurrencePath(operation, occurrence);
        MockHttpServletRequestBuilder settlement = request(HttpMethod.POST, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"SKIPPED\"}");

        // when
        MvcResult result = perform(settlement);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        PaymentOccurrence stored = storedOccurrence(owner, occurrence);
        assertThat(stored.status()).isEqualTo(dev.velma.payments.domain.PaymentStatus.EXPECTED);
    }

    private void reopenPaymentOccurrence(ContractOperation operation) throws Exception {
        // given
        Person owner = person("occurrence-owner-" + UUID.randomUUID());
        Person other = person("occurrence-other-" + UUID.randomUUID());
        PaymentOccurrence occurrence = oneOffPaymentOf(owner);
        occurrenceService()
                .settle(
                        owner.id(),
                        occurrence.id(),
                        new SettleCommand(
                                dev.velma.payments.domain.PaymentStatus.SKIPPED, null, null, null, null, null));

        String path = occurrencePath(operation, occurrence);

        // when
        var reopening = request(HttpMethod.POST, path).with(login(other)).with(csrf());
        MvcResult result = perform(reopening);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        PaymentOccurrence stored = storedOccurrence(owner, occurrence);
        assertThat(stored.status()).isEqualTo(dev.velma.payments.domain.PaymentStatus.SKIPPED);
    }

    private void uploadPaymentServiceAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-att-owner-" + UUID.randomUUID());
        Person other = person("pay-att-other-" + UUID.randomUUID());
        UUID serviceId = paymentServiceOf(owner).service().id();
        String path = operation.path().replace("{id}", serviceId.toString());
        MockMultipartFile file = new MockMultipartFile("file", "scan.png", MediaType.IMAGE_PNG_VALUE, pngContent());
        var upload =
                multipart(HttpMethod.POST, path).file(file).with(login(other)).with(csrf());

        // when
        MvcResult result = mockMvc().perform(upload).andReturn();

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(paymentServiceAttachmentLinks(serviceId)).isZero();
    }

    private void listPaymentServiceAttachments(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-att-owner-" + UUID.randomUUID());
        Person other = person("pay-att-other-" + UUID.randomUUID());
        UUID serviceId = paymentServiceOf(owner).service().id();
        paymentAttachmentService().uploadToService(owner.id(), serviceId, pngUpload());
        String path = operation.path().replace("{id}", serviceId.toString());

        // when
        var listing = get(path).with(login(other));
        MvcResult result = perform(listing);

        // then
        List<PaymentAttachment> kept = paymentAttachmentService().listForService(owner.id(), serviceId);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(kept).hasSize(1);
    }

    private void deletePaymentServiceAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-att-owner-" + UUID.randomUUID());
        Person other = person("pay-att-other-" + UUID.randomUUID());
        UUID serviceId = paymentServiceOf(owner).service().id();
        PaymentAttachment attachment = paymentAttachmentService().uploadToService(owner.id(), serviceId, pngUpload());
        String fileId = attachment.fileId().toString();
        String base = operation.path().replace("{id}", serviceId.toString());
        String path = base.replace("{fileId}", fileId);

        // when
        var removal = request(HttpMethod.DELETE, path).with(login(other)).with(csrf());
        MvcResult result = perform(removal);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(paymentServiceAttachmentLinks(serviceId)).isEqualTo(1L);
    }

    private void uploadPaymentOccurrenceAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-att-owner-" + UUID.randomUUID());
        Person other = person("pay-att-other-" + UUID.randomUUID());
        UUID occurrenceId = oneOffPaymentOf(owner).id();
        String path = operation.path().replace("{id}", occurrenceId.toString());
        MockMultipartFile file = new MockMultipartFile("file", "scan.png", MediaType.IMAGE_PNG_VALUE, pngContent());
        var upload =
                multipart(HttpMethod.POST, path).file(file).with(login(other)).with(csrf());

        // when
        MvcResult result = mockMvc().perform(upload).andReturn();

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(paymentOccurrenceAttachmentLinks(occurrenceId)).isZero();
    }

    private void listPaymentOccurrenceAttachments(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-att-owner-" + UUID.randomUUID());
        Person other = person("pay-att-other-" + UUID.randomUUID());
        UUID occurrenceId = oneOffPaymentOf(owner).id();
        paymentAttachmentService().uploadToOccurrence(owner.id(), occurrenceId, pngUpload());
        String path = operation.path().replace("{id}", occurrenceId.toString());

        // when
        var listing = get(path).with(login(other));
        MvcResult result = perform(listing);

        // then
        List<PaymentAttachment> kept = paymentAttachmentService().listForOccurrence(owner.id(), occurrenceId);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(kept).hasSize(1);
    }

    private void deletePaymentOccurrenceAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-att-owner-" + UUID.randomUUID());
        Person other = person("pay-att-other-" + UUID.randomUUID());
        UUID occurrenceId = oneOffPaymentOf(owner).id();
        PaymentAttachment attachment =
                paymentAttachmentService().uploadToOccurrence(owner.id(), occurrenceId, pngUpload());

        String fileId = attachment.fileId().toString();
        String base = operation.path().replace("{id}", occurrenceId.toString());
        String path = base.replace("{fileId}", fileId);

        // when
        var removal = request(HttpMethod.DELETE, path).with(login(other)).with(csrf());
        MvcResult result = perform(removal);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(paymentOccurrenceAttachmentLinks(occurrenceId)).isEqualTo(1L);
    }

    private void remindPaymentOccurrence(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-rem-owner-" + UUID.randomUUID());
        Person other = person("pay-rem-other-" + UUID.randomUUID());
        UUID occurrenceId = oneOffPaymentOf(owner).id();
        String path = operation.path().replace("{id}", occurrenceId.toString());
        MockHttpServletRequestBuilder remind = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"date\":\"2099-01-01\"}");

        // when
        MvcResult result = perform(remind);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(reminderOf(owner, occurrenceId)).isNull();
    }

    private void cancelPaymentOccurrenceReminder(ContractOperation operation) throws Exception {
        // given
        Person owner = person("pay-rem-owner-" + UUID.randomUUID());
        Person other = person("pay-rem-other-" + UUID.randomUUID());
        UUID occurrenceId = oneOffPaymentOf(owner).id();
        LocalDate day = LocalDate.of(2099, 1, 1);
        occurrenceService().remindLater(owner.id(), occurrenceId, day);
        String path = operation.path().replace("{id}", occurrenceId.toString());

        // when
        var removal = request(HttpMethod.DELETE, path).with(login(other)).with(csrf());
        MvcResult result = perform(removal);

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(reminderOf(owner, occurrenceId)).isEqualTo(day);
    }

    private @Nullable LocalDate reminderOf(Person owner, UUID occurrenceId) {
        var details = occurrenceService().get(owner.id(), occurrenceId);
        return details.occurrence().reminderDate();
    }

    private FileUpload pngUpload() {
        return new FileUpload("scan.png", new ByteArrayInputStream(pngContent()));
    }

    private PaymentAttachmentService paymentAttachmentService() {
        return bean(PaymentAttachmentService.class);
    }

    private long paymentServiceAttachmentLinks(UUID serviceId) {
        return jdbc().sql("select count(*) from payment_service_attachment where service_id = ?")
                .param(serviceId)
                .query(Long.class)
                .single();
    }

    private long paymentOccurrenceAttachmentLinks(UUID occurrenceId) {
        return jdbc().sql("select count(*) from payment_occurrence_attachment where occurrence_id = ?")
                .param(occurrenceId)
                .query(Long.class)
                .single();
    }

    private PaymentOccurrence oneOffPaymentOf(Person owner) {
        var draft = new OccurrenceDraft("one-off-" + UUID.randomUUID(), null, null, ANCHOR, null, null);
        return occurrenceService().createOneOff(owner.id(), draft, List.of()).occurrence();
    }

    private static String servicePath(ContractOperation operation, PaymentServiceView service) {
        UUID id = serviceIdOf(service);
        String template = operation.path();

        return template.replace("{id}", id.toString());
    }

    private static String occurrencePath(ContractOperation operation, PaymentOccurrence occurrence) {
        UUID id = occurrence.id();
        String template = operation.path();

        return template.replace("{id}", id.toString());
    }

    private static UUID serviceIdOf(PaymentServiceView view) {
        PaymentService service = view.service();
        return service.id();
    }

    private static String serviceTitleOf(PaymentServiceView view) {
        PaymentService service = view.service();
        return service.title();
    }

    private static ScheduleRule scheduleOf(PaymentServiceView view) {
        PaymentService service = view.service();
        return service.schedule();
    }

    private static @Nullable LocalDate endDateOf(PaymentServiceView view) {
        PaymentService service = view.service();
        return service.endDate();
    }

    private PaymentServiceView storedService(Person owner, PaymentServiceView service) {
        UUID id = serviceIdOf(service);
        return paymentServiceCatalog().get(owner.id(), id);
    }

    private PaymentOccurrence storedOccurrence(Person owner, PaymentOccurrence occurrence) {
        var details = occurrenceService().get(owner.id(), occurrence.id());
        return details.occurrence();
    }

    private OccurrenceService occurrenceService() {
        return bean(OccurrenceService.class);
    }

    private void getTaskList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-list-owner-" + UUID.randomUUID());
        Person other = person("task-list-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        String listId = list.id().toString();
        String path = operation.path().replace("{id}", listId);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        TaskList stillThere = taskListService().get(owner.id(), list.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stillThere.id()).isEqualTo(list.id());
    }

    private void updateTaskList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-list-owner-" + UUID.randomUUID());
        Person other = person("task-list-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        String listId = list.id().toString();
        String path = operation.path().replace("{id}", listId);
        String body = "{\"name\":\"renamed-" + UUID.randomUUID() + "\"}";
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(update);

        // then
        TaskList unchanged = taskListService().get(owner.id(), list.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.name()).isEqualTo(list.name());
    }

    private void archiveTaskList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-list-owner-" + UUID.randomUUID());
        Person other = person("task-list-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        String listId = list.id().toString();
        String path = operation.path().replace("{id}", listId);
        String body = "{\"archived\":true}";
        MockHttpServletRequestBuilder archive = request(HttpMethod.PATCH, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(archive);

        // then
        TaskList unchanged = taskListService().get(owner.id(), list.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.archived()).isFalse();
    }

    private void deleteTaskList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-list-owner-" + UUID.randomUUID());
        Person other = person("task-list-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        String listId = list.id().toString();
        String path = operation.path().replace("{id}", listId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored = taskListService().find(owner.id(), list.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    private void moveTaskList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-list-owner-" + UUID.randomUUID());
        Person other = person("task-list-other-" + UUID.randomUUID());
        TaskList first = taskListOf(owner, "Pierwsza");
        taskListOf(owner, "Druga");
        String firstId = first.id().toString();
        String path = operation.path().replace("{id}", firstId);
        String body = "{\"targetPosition\":2}";
        MockHttpServletRequestBuilder move = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(move);

        // then
        TaskList unchanged = taskListService().get(owner.id(), first.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.position()).isEqualTo(1);
    }

    private void getTask(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        Task stillThere = taskService().get(owner.id(), task.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stillThere.id()).isEqualTo(task.id());
    }

    private void updateTask(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        String body = "{\"title\":\"Przejete\"}";
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(update);

        // then
        Task unchanged = taskService().get(owner.id(), task.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.title()).isEqualTo(task.title());
    }

    private void deleteTask(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored = taskService().find(owner.id(), task.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    private void setTaskOccurrenceStatus(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = recurringTaskOf(owner);
        String path = occurrencePath(operation, task);
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"COMPLETED\"}");

        // when
        MvcResult result = perform(update);

        // then
        Long stored = occurrenceStatusCount(task);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isZero();
    }

    private void clearTaskOccurrenceStatus(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = recurringTaskOf(owner);
        taskOccurrenceService().setOccurrenceStatus(owner.id(), task.id(), ANCHOR, OccurrenceStatus.COMPLETED);
        String path = occurrencePath(operation, task);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        Long stored = occurrenceStatusCount(task);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isEqualTo(1L);
    }

    private static String occurrencePath(ContractOperation operation, Task task) {
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);

        return path.replace("{date}", ANCHOR.toString());
    }

    private Long occurrenceStatusCount(Task task) {
        return jdbc().sql("select count(*) from task_occurrence_status where task_id = ?")
                .param(task.id())
                .query(Long.class)
                .single();
    }

    private Task recurringTaskOf(Person owner) {
        TaskDraft draft = new TaskDraft(
                "Powtarzalne",
                null,
                TaskPriority.NONE,
                null,
                List.of(),
                ANCHOR,
                null,
                null,
                null,
                null,
                Recurrence.DAILY,
                null);

        return taskService().create(owner.id(), draft);
    }

    private void completeTask(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder completion =
                request(HttpMethod.POST, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(completion);

        // then
        Task unchanged = taskService().get(owner.id(), task.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.completedAt()).isNull();
    }

    private void reopenTask(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        taskService().complete(owner.id(), task.id());
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder reopening =
                request(HttpMethod.POST, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(reopening);

        // then
        Task unchanged = taskService().get(owner.id(), task.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.completedAt()).isNotNull();
    }

    private void archiveTask(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder archive =
                request(HttpMethod.POST, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(archive);

        // then
        Task unchanged = taskService().get(owner.id(), task.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.archivedAt()).isNull();
    }

    private void restoreTask(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        taskService().archive(owner.id(), task.id());
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder restore =
                request(HttpMethod.POST, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(restore);

        // then
        Task unchanged = taskService().get(owner.id(), task.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.archivedAt()).isNotNull();
    }

    private void uploadTaskAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockMultipartFile file = new MockMultipartFile("file", "scan.png", MediaType.IMAGE_PNG_VALUE, pngContent());
        var upload =
                multipart(HttpMethod.POST, path).file(file).with(login(other)).with(csrf());

        // when
        MvcResult result = mockMvc().perform(upload).andReturn();

        // then
        Long links = jdbc().sql("select count(*) from task_attachment where task_id = ?")
                .param(task.id())
                .query(Long.class)
                .single();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(links).isZero();
    }

    private void listTaskAttachments(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        TaskAttachment attachment = attachTask(owner, task, "scan.png", pngContent());
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder list = get(path).with(login(other));

        // when
        MvcResult result = perform(list);

        // then
        TaskAttachment unchanged = taskAttachmentService().list(owner.id(), task.id()).stream()
                .filter(item -> item.fileId().equals(attachment.fileId()))
                .findFirst()
                .orElseThrow();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.fileId()).isEqualTo(attachment.fileId());
    }

    private void deleteTaskAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-owner-" + UUID.randomUUID());
        Person other = person("task-other-" + UUID.randomUUID());
        Task task = taskOf(owner);
        TaskAttachment attachment = attachTask(owner, task, "scan.png", pngContent());
        String taskId = task.id().toString();
        String fileId = attachment.fileId().toString();
        String path = operation.path().replace("{id}", taskId).replace("{fileId}", fileId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored =
                bean(FileService.class).find(owner.id(), attachment.fileId()).isPresent();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
        List<TaskAttachment> remaining = taskAttachmentService().list(owner.id(), task.id());
        assertThat(remaining).hasSize(1);
    }

    private TaskAttachment attachTask(Person owner, Task task, String name, byte[] content) {
        FileUpload upload = new FileUpload(name, new ByteArrayInputStream(content));
        return taskAttachmentService().upload(owner.id(), task.id(), upload);
    }

    private TaskAttachmentService taskAttachmentService() {
        return bean(TaskAttachmentService.class);
    }

    private void getNote(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        Note stillThere = noteService().get(owner.id(), note.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stillThere.id()).isEqualTo(note.id());
    }

    private void updateNote(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Przejęta\"}");

        // when
        MvcResult result = perform(update);

        // then
        Note unchanged = noteService().get(owner.id(), note.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.content()).isEqualTo(note.content());
    }

    private void patchNoteFlags(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        MockHttpServletRequestBuilder patch = request(HttpMethod.PATCH, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"pinned\":true}");

        // when
        MvcResult result = perform(patch);

        // then
        Note unchanged = noteService().get(owner.id(), note.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.pinned()).isFalse();
    }

    private void appendNote(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        String body = "{\"content\":\"Przejęte\",\"requestId\":\"" + UUID.randomUUID() + "\"}";
        MockHttpServletRequestBuilder append = request(HttpMethod.POST, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(append);

        // then
        Note unchanged = noteService().get(owner.id(), note.id());
        Long appendRows = jdbc().sql("select count(*) from note_append where note_id = ?")
                .param(note.id())
                .query(Long.class)
                .single();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.content()).isEqualTo(note.content());
        assertThat(appendRows).isZero();
    }

    private void deleteNote(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored = noteService().find(owner.id(), note.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    private void moveNoteToList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        NoteList list = noteListOf(owner, "Lista");
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        String body = "{\"listId\":\"" + list.id() + "\"}";
        MockHttpServletRequestBuilder move = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(move);

        // then
        Note unchanged = noteService().get(owner.id(), note.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.listId()).isNull();
    }

    private void uploadNoteAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        MockMultipartFile file = new MockMultipartFile("file", "scan.png", MediaType.IMAGE_PNG_VALUE, pngContent());
        var upload =
                multipart(HttpMethod.POST, path).file(file).with(login(other)).with(csrf());

        // when
        MvcResult result = mockMvc().perform(upload).andReturn();

        // then
        Long links = jdbc().sql("select count(*) from note_attachment where note_id = ?")
                .param(note.id())
                .query(Long.class)
                .single();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(links).isZero();
    }

    private void listNoteAttachments(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        NoteAttachment attachment = attach(owner, note, "scan.png", pngContent());
        String noteId = note.id().toString();
        String path = operation.path().replace("{id}", noteId);
        MockHttpServletRequestBuilder list = get(path).with(login(other));

        // when
        MvcResult result = perform(list);

        // then
        NoteAttachment unchanged = noteAttachmentService().list(owner.id(), note.id()).stream()
                .filter(item -> item.fileId().equals(attachment.fileId()))
                .findFirst()
                .orElseThrow();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.fileId()).isEqualTo(attachment.fileId());
    }

    private void deleteNoteAttachment(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        Note note = noteOf(owner);
        NoteAttachment attachment = attach(owner, note, "scan.png", pngContent());
        String noteId = note.id().toString();
        String fileId = attachment.fileId().toString();
        String path = operation.path().replace("{id}", noteId).replace("{fileId}", fileId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored =
                bean(FileService.class).find(owner.id(), attachment.fileId()).isPresent();

        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
        List<NoteAttachment> remaining = noteAttachmentService().list(owner.id(), note.id());
        assertThat(remaining).hasSize(1);
    }

    private NoteAttachment attach(Person owner, Note note, String name, byte[] content) {
        FileUpload upload = new FileUpload(name, new ByteArrayInputStream(content));
        return noteAttachmentService().upload(owner.id(), note.id(), upload);
    }

    private NoteAttachmentService noteAttachmentService() {
        return bean(NoteAttachmentService.class);
    }

    private static byte[] pngContent() {
        return new byte[] {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
    }

    private void getNoteList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-list-owner-" + UUID.randomUUID());
        Person other = person("note-list-other-" + UUID.randomUUID());
        NoteList list = noteListOf(owner, "Lista");
        String listId = list.id().toString();
        String path = operation.path().replace("{id}", listId);
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        NoteList stillThere = noteListService().get(owner.id(), list.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stillThere.id()).isEqualTo(list.id());
    }

    private void updateNoteList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-list-owner-" + UUID.randomUUID());
        Person other = person("note-list-other-" + UUID.randomUUID());
        NoteList list = noteListOf(owner, "Lista");
        String listId = list.id().toString();
        String path = operation.path().replace("{id}", listId);
        String body = "{\"name\":\"renamed-" + UUID.randomUUID() + "\"}";
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(update);

        // then
        NoteList unchanged = noteListService().get(owner.id(), list.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.name()).isEqualTo(list.name());
    }

    private void deleteNoteList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-list-owner-" + UUID.randomUUID());
        Person other = person("note-list-other-" + UUID.randomUUID());
        NoteList list = noteListOf(owner, "Lista");
        String listId = list.id().toString();
        String path = operation.path().replace("{id}", listId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        boolean stored = noteListService().find(owner.id(), list.id()).isPresent();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(stored).isTrue();
    }

    private void moveNoteList(ContractOperation operation) throws Exception {
        // given
        Person owner = person("note-list-owner-" + UUID.randomUUID());
        Person other = person("note-list-other-" + UUID.randomUUID());
        NoteList first = noteListOf(owner, "Pierwsza");
        noteListOf(owner, "Druga");
        String firstId = first.id().toString();
        String path = operation.path().replace("{id}", firstId);
        String body = "{\"targetPosition\":2}";
        MockHttpServletRequestBuilder move = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(move);

        // then
        NoteList unchanged = noteListService().get(owner.id(), first.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.position()).isEqualTo(1);
    }

    private Note noteOf(Person owner) {
        return noteService().create(owner.id(), new NoteDraft("Notatka", "Treść", List.of()));
    }

    private NoteService noteService() {
        return bean(NoteService.class);
    }

    private NoteList noteListOf(Person owner, String name) {
        return noteListService().create(owner.id(), new NoteListDraft(name));
    }

    private NoteListService noteListService() {
        return bean(NoteListService.class);
    }

    private Task taskOf(Person owner) {
        TaskDraft draft = new TaskDraft(
                "Zadanie", null, TaskPriority.NONE, null, List.of(), null, null, null, null, null, null, null);

        return taskService().create(owner.id(), draft);
    }

    private TaskService taskService() {
        return bean(TaskService.class);
    }

    private TaskOccurrenceService taskOccurrenceService() {
        return bean(TaskOccurrenceService.class);
    }

    private TaskList taskListOf(Person owner, String name) {
        return taskListService().create(owner.id(), new TaskListDraft(name));
    }

    private TaskListService taskListService() {
        return bean(TaskListService.class);
    }

    private Tag tagOf(Person owner) {
        String name = "tag-" + UUID.randomUUID();
        return tagService().create(owner.id(), new TagDraft(name, null));
    }

    private TagService tagService() {
        return bean(TagService.class);
    }

    private PaymentMethod paymentMethodOf(Person owner) {
        String name = "method-" + UUID.randomUUID();
        var draft = new PaymentMethodDraft(PaymentMethodType.CASH, name, false, null, null, null, null, null);

        return paymentMethodService().create(owner.id(), draft);
    }

    private PaymentServiceView paymentServiceOf(Person owner) {
        var draft = new PaymentServiceDraft(
                ServiceType.BILL,
                "service-" + UUID.randomUUID(),
                null,
                List.of(),
                null,
                null,
                null,
                SettleMode.MANUAL,
                true,
                null,
                ProviderDetails.EMPTY,
                ServiceReminders.INHERIT);

        var rule = ScheduleRule.fromAnchor(ANCHOR, ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY);
        return paymentServiceCatalog().create(owner.id(), draft, rule);
    }

    private PaymentServiceCatalog paymentServiceCatalog() {
        return bean(PaymentServiceCatalog.class);
    }

    private PaymentMethodService paymentMethodService() {
        return bean(PaymentMethodService.class);
    }

    private MockHttpServletRequestBuilder requestFor(ContractOperation operation) {
        String methodName = operation.method().toUpperCase(Locale.ROOT);
        HttpMethod method = HttpMethod.valueOf(methodName);
        String path = concretePath(operation.path());
        MockHttpServletRequestBuilder builder = request(method, path);
        if (WRITE_METHODS.contains(operation.method())) {
            builder = builder.contentType(MediaType.APPLICATION_JSON).content("{}");
        }

        return builder.with(csrf());
    }

    private static boolean isUnauthenticatedRejection(MvcResult result) throws Exception {
        if (statusOf(result) != 401) {
            return false;
        }

        JsonNode body = MAPPER.readTree(bodyOf(result));
        String code = body.path("code").asString();

        return CommonError.UNAUTHENTICATED.getCode().equals(code);
    }

    private static String concretePath(String template) {
        String id = UUID.randomUUID().toString();
        return PATH_VARIABLE.matcher(template).replaceAll(id);
    }

    private static boolean hasPathVariable(String path) {
        return PATH_VARIABLE.matcher(path).find();
    }

    private static List<ContractOperation> operations() throws Exception {
        String contract = Files.readString(ContractFile.path());
        JsonNode paths = MAPPER.readTree(contract).path("paths");

        return ContractOperations.read(paths);
    }

    private void getKanbanColumns(ContractOperation operation) throws Exception {
        // given
        Person owner = person("kanban-column-owner-" + UUID.randomUUID());
        Person other = person("kanban-column-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        String path = operation.path().replace("{listId}", listId.toString());
        MockHttpServletRequestBuilder read = get(path).with(login(other));

        // when
        MvcResult result = perform(read);

        // then
        List<KanbanColumn> columns = kanbanColumnsOf(owner, listId);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(columns).isEmpty();
    }

    private void createKanbanColumn(ContractOperation operation) throws Exception {
        // given
        Person owner = person("kanban-column-owner-" + UUID.randomUUID());
        Person other = person("kanban-column-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        String path = operation.path().replace("{listId}", listId.toString());
        MockHttpServletRequestBuilder create = request(HttpMethod.POST, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Przejeta\"}");

        // when
        MvcResult result = perform(create);

        // then
        List<KanbanColumn> columns = kanbanColumnsOf(owner, listId);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(columns).isEmpty();
    }

    private void updateKanbanColumn(ContractOperation operation) throws Exception {
        // given
        Person owner = person("kanban-column-owner-" + UUID.randomUUID());
        Person other = person("kanban-column-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        KanbanColumn column = kanbanColumnOf(owner, listId, "Kolumna");
        UUID columnId = column.id();
        String path = kanbanPath(operation, listId, columnId);
        MockHttpServletRequestBuilder update = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Przejeta\"}");

        // when
        MvcResult result = perform(update);

        // then
        List<KanbanColumn> columns = kanbanColumnsOf(owner, listId);
        KanbanColumn unchanged = columns.getFirst();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.name()).isEqualTo(column.name());
    }

    private void deleteKanbanColumn(ContractOperation operation) throws Exception {
        // given
        Person owner = person("kanban-column-owner-" + UUID.randomUUID());
        Person other = person("kanban-column-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        KanbanColumn column = kanbanColumnOf(owner, listId, "Kolumna");
        UUID columnId = column.id();
        String path = kanbanPath(operation, listId, columnId);
        MockHttpServletRequestBuilder deletion =
                request(HttpMethod.DELETE, path).with(login(other)).with(csrf());

        // when
        MvcResult result = perform(deletion);

        // then
        List<KanbanColumn> columns = kanbanColumnsOf(owner, listId);
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(columns).extracting(KanbanColumn::id).containsExactly(columnId);
    }

    private void moveKanbanColumn(ContractOperation operation) throws Exception {
        // given
        Person owner = person("kanban-column-owner-" + UUID.randomUUID());
        Person other = person("kanban-column-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        KanbanColumn first = kanbanColumnOf(owner, listId, "Pierwsza");
        UUID firstId = first.id();
        kanbanColumnOf(owner, listId, "Druga");
        String path = kanbanPath(operation, listId, firstId);
        MockHttpServletRequestBuilder move = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetPosition\":2}");

        // when
        MvcResult result = perform(move);

        // then
        List<KanbanColumn> columns = kanbanColumnsOf(owner, listId);
        KanbanColumn unchanged = columns.getFirst();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.position()).isEqualTo(1);
    }

    private void moveKanbanCard(ContractOperation operation) throws Exception {
        // given
        Person owner = person("kanban-card-owner-" + UUID.randomUUID());
        Person other = person("kanban-card-other-" + UUID.randomUUID());
        TaskList list = taskListOf(owner, "Lista");
        UUID listId = list.id();
        KanbanColumn column = kanbanColumnOf(owner, listId, "Kolumna");
        Task task = cardTaskOf(owner, listId, column.id());
        String taskId = task.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder move = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"kanbanColumnId\":null,\"targetPosition\":1}");

        // when
        MvcResult result = perform(move);

        // then
        Task unchanged = taskService().get(owner.id(), task.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(unchanged.kanbanColumnId()).isEqualTo(column.id());
    }

    private void moveTaskPosition(ContractOperation operation) throws Exception {
        // given
        Person owner = person("task-order-owner-" + UUID.randomUUID());
        Person other = person("task-order-other-" + UUID.randomUUID());
        Task first = taskOf(owner);
        Task second = taskOf(owner);
        String taskId = second.id().toString();
        String path = operation.path().replace("{id}", taskId);
        MockHttpServletRequestBuilder move = request(HttpMethod.PUT, path)
                .with(login(other))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"targetPosition\":1}");

        // when
        MvcResult result = perform(move);

        // then
        Integer position = jdbc().sql("select list_position from task where id = ?")
                .param(second.id())
                .query(Integer.class)
                .single();

        Task unchanged = taskService().get(owner.id(), first.id());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(position).isEqualTo(2);
        assertThat(unchanged.id()).isEqualTo(first.id());
    }

    private Task cardTaskOf(Person owner, UUID listId, UUID columnId) {
        TaskDraft draft = new TaskDraft(
                "Karta", null, TaskPriority.NONE, listId, List.of(), null, null, null, null, null, null, null);

        return taskService().create(owner.id(), draft, columnId);
    }

    private static String kanbanPath(ContractOperation operation, UUID listId, UUID columnId) {
        return operation.path().replace("{listId}", listId.toString()).replace("{columnId}", columnId.toString());
    }

    private KanbanColumn kanbanColumnOf(Person owner, UUID listId, String name) {
        return kanbanColumnService().create(owner.id(), listId, new KanbanColumnDraft(name));
    }

    private List<KanbanColumn> kanbanColumnsOf(Person owner, UUID listId) {
        return kanbanColumnService()
                .list(owner.id(), listId, new PageQuery(null, null, null))
                .items();
    }

    private KanbanColumnService kanbanColumnService() {
        return bean(KanbanColumnService.class);
    }

    /** A check that another person receives 404 on the operation's own resource. */
    @FunctionalInterface
    private interface IsolationFixture {

        void verify(ContractOperation operation) throws Exception;
    }
}
