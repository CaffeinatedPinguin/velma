package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

import dev.velma.files.FileProperties;
import dev.velma.identity.Person;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.StorageProbe;
import dev.velma.testsupport.TestClock;
import dev.velma.web.PageQuery;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** The attachments of services and occurrences on PostgreSQL: types, isolation, detaching and cascades. */
class PaymentAttachmentIntegrationTest extends SecurityIntegrationTest {

    private static final String SERVICES = "/api/v1/payments/services/";

    private static final String OCCURRENCES = "/api/v1/payments/occurrences/";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final byte[] PDF = "%PDF-1.4\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);

    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x01};

    private static final byte[] HTML =
            "<!doctype html><html><body>attack</body></html>".getBytes(StandardCharsets.UTF_8);

    private static final byte[] SVG =
            "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>".getBytes(StandardCharsets.UTF_8);

    private static final byte[] TEXT = "plain".getBytes(StandardCharsets.UTF_8);

    private static final LocalDate START = LocalDate.of(2026, 1, 10);

    @BeforeEach
    void pinTheClock() {
        bean(TestClock.class).pinAt(Instant.parse("2026-03-15T10:00:00Z"));
    }

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void uploadsListsAndDetachesDocumentsOfServicesAndFilesOfOccurrences() throws Exception {
        // given
        Person owner = person("pa-" + UUID.randomUUID());
        UUID serviceId = serviceOf(owner);
        UUID occurrenceId = firstOccurrence(owner, serviceId);
        String service = SERVICES + serviceId;
        String occurrence = OCCURRENCES + occurrenceId;

        // when
        MvcResult serviceUpload = upload(service, owner, "umowa.pdf", PDF);
        MvcResult occurrenceUpload = upload(occurrence, owner, "faktura.png", PNG);
        JsonNode serviceList = json(list(service, owner));

        // then
        assertThat(statusOf(serviceUpload)).isEqualTo(201);
        assertThat(statusOf(occurrenceUpload)).isEqualTo(201);
        assertThat(serviceList.size()).isEqualTo(1);
        JsonNode first = serviceList.path(0);
        String name = first.path("name").asString();
        assertThat(name).isEqualTo("umowa.pdf");
        assertThat(listSize(occurrence, owner)).isEqualTo(1);

        // when
        int removedOccurrenceFile = removeStatus(occurrence, owner, fileId(occurrenceUpload));
        int removedServiceFile = removeStatus(service, owner, fileId(serviceUpload));

        // then
        assertThat(removedOccurrenceFile).isEqualTo(204);
        assertThat(removedServiceFile).isEqualTo(204);
        assertThat(listSize(occurrence, owner)).isZero();
        assertThat(storedFiles(owner)).isZero();
    }

    @Test
    void acceptsOnlyDocumentsAndImagesByContentAndExtension() throws Exception {
        // given
        Person owner = person("pa-type-" + UUID.randomUUID());
        UUID serviceId = serviceOf(owner);
        UUID occurrenceId = firstOccurrence(owner, serviceId);
        String[] targets = {SERVICES + serviceId, OCCURRENCES + occurrenceId};

        for (String target : targets) {
            // when
            MvcResult text = upload(target, owner, "note.txt", TEXT);
            MvcResult html = upload(target, owner, "page.pdf", HTML);
            MvcResult svg = upload(target, owner, "image.pdf", SVG);
            MvcResult mismatch = upload(target, owner, "scan.png", PDF);

            // then
            for (MvcResult rejected : List.of(text, html, svg, mismatch)) {
                assertThat(statusOf(rejected)).isEqualTo(400);
                assertThat(code(rejected)).isEqualTo("file_type_not_allowed");
            }
        }

        assertThat(storedFiles(owner)).isZero();
    }

    @Test
    void aDocumentOfTheServiceIsNotDetachedThroughAnOccurrence() throws Exception {
        // given
        Person owner = person("pa-cross-" + UUID.randomUUID());
        UUID serviceId = serviceOf(owner);
        UUID occurrenceId = firstOccurrence(owner, serviceId);
        String service = SERVICES + serviceId;
        String occurrence = OCCURRENCES + occurrenceId;
        UUID serviceFile = fileId(upload(service, owner, "umowa.pdf", PDF));
        UUID occurrenceFile = fileId(upload(occurrence, owner, "faktura.pdf", PDF));

        // when
        int throughOccurrence = removeStatus(occurrence, owner, serviceFile);
        int throughService = removeStatus(service, owner, occurrenceFile);

        // then
        assertThat(throughOccurrence).isEqualTo(404);
        assertThat(throughService).isEqualTo(404);
        assertThat(storedFiles(owner)).isEqualTo(2L);
        assertThat(listSize(service, owner)).isEqualTo(1);
    }

    @Test
    void anotherPersonGetsNotFoundForEveryAttachmentOperation() throws Exception {
        // given
        Person owner = person("pa-owner-" + UUID.randomUUID());
        Person other = person("pa-other-" + UUID.randomUUID());
        UUID serviceId = serviceOf(owner);
        UUID occurrenceId = firstOccurrence(owner, serviceId);
        String service = SERVICES + serviceId;
        String occurrence = OCCURRENCES + occurrenceId;
        UUID file = fileId(upload(service, owner, "umowa.pdf", PDF));

        // when
        MvcResult serviceUpload = upload(service, other, "x.pdf", PDF);
        MvcResult occurrenceUpload = upload(occurrence, other, "x.pdf", PDF);
        MvcResult serviceList = list(service, other);
        MvcResult occurrenceList = list(occurrence, other);
        int removed = removeStatus(service, other, file);

        // then
        assertThat(statusOf(serviceUpload)).isEqualTo(404);
        assertThat(statusOf(occurrenceUpload)).isEqualTo(404);
        assertThat(statusOf(serviceList)).isEqualTo(404);
        assertThat(statusOf(occurrenceList)).isEqualTo(404);
        assertThat(removed).isEqualTo(404);
        assertThat(storedFiles(owner)).isEqualTo(1L);
    }

    @Test
    void anOversizedFileAnswers413() throws Exception {
        // given
        Person owner = person("pa-big-" + UUID.randomUUID());
        UUID serviceId = serviceOf(owner);
        long limit = bean(FileProperties.class).maxSize().toBytes();
        byte[] big = new byte[(int) limit + 1];
        System.arraycopy(PDF, 0, big, 0, PDF.length);

        // when
        MvcResult result = upload(SERVICES + serviceId, owner, "huge.pdf", big);

        // then
        assertThat(statusOf(result)).isEqualTo(413);
        assertThat(storedFiles(owner)).isZero();
    }

    @Test
    void deletingAServiceRemovesTheFilesOfTheServiceAndOfAllItsOccurrences() throws Exception {
        // given
        Person owner = person("pa-del-" + UUID.randomUUID());
        UUID serviceId = serviceOf(owner);
        UUID occurrenceId = firstOccurrence(owner, serviceId);
        StorageProbe storage = bean(StorageProbe.class);
        storage.reset();
        upload(SERVICES + serviceId, owner, "umowa.pdf", PDF);
        Path serviceContent = contentPathOf(storage);
        upload(OCCURRENCES + occurrenceId, owner, "faktura.pdf", PDF);
        Path occurrenceContent = contentPathOf(storage);
        UUID otherService = serviceOf(owner);
        upload(SERVICES + otherService, owner, "inna.pdf", PDF);
        Path otherContent = contentPathOf(storage);

        // when
        bean(PaymentServiceCatalog.class).delete(owner.id(), serviceId);

        // then
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(serviceContent).doesNotExist();
        assertThat(occurrenceContent).doesNotExist();
        assertThat(otherContent).exists();
    }

    @Test
    void aRolledBackServiceDeleteKeepsTheFiles() throws Exception {
        // given
        Person owner = person("pa-rollback-" + UUID.randomUUID());
        UUID serviceId = serviceOf(owner);
        UUID occurrenceId = firstOccurrence(owner, serviceId);
        StorageProbe storage = bean(StorageProbe.class);
        storage.reset();
        upload(SERVICES + serviceId, owner, "umowa.pdf", PDF);
        Path serviceContent = contentPathOf(storage);
        upload(OCCURRENCES + occurrenceId, owner, "faktura.pdf", PDF);
        Path occurrenceContent = contentPathOf(storage);
        TransactionTemplate transaction = new TransactionTemplate(bean(PlatformTransactionManager.class));

        // when
        assertThatThrownBy(() -> transaction.executeWithoutResult(status -> {
                    bean(PaymentServiceCatalog.class).delete(owner.id(), serviceId);
                    throw new IllegalStateException("rollback");
                }))
                .isInstanceOf(IllegalStateException.class);

        // then
        assertThat(storedFiles(owner)).isEqualTo(2L);
        assertThat(serviceContent).exists();
        assertThat(occurrenceContent).exists();
    }

    @Test
    void deletingAOneOffPaymentRemovesItsFiles() throws Exception {
        // given
        Person owner = person("pa-oneoff-" + UUID.randomUUID());
        var draft = new OccurrenceDraft("Jednorazowa", null, null, START, null, null);
        UUID id = bean(OccurrenceService.class)
                .createOneOff(owner.id(), draft, List.of())
                .occurrence()
                .id();

        StorageProbe storage = bean(StorageProbe.class);
        storage.reset();
        upload(OCCURRENCES + id, owner, "paragon.png", PNG);
        Path content = contentPathOf(storage);

        // when
        bean(OccurrenceService.class).delete(owner.id(), id);

        // then
        assertThat(storedFiles(owner)).isZero();
        assertThat(content).doesNotExist();
    }

    private UUID serviceOf(Person owner) {
        var draft = PaymentFixtures.draft(
                "Internet " + UUID.randomUUID(), ServiceReminders.INHERIT, null, SettleMode.MANUAL);

        return PaymentFixtures.create(
                bean(PaymentServiceCatalog.class),
                owner,
                draft,
                PaymentFixtures.monthly(START, ScheduleVariant.FIXED_DAY));
    }

    private UUID firstOccurrence(Person owner, UUID serviceId) {
        var page = bean(PaymentServiceCatalog.class).history(owner.id(), serviceId, new PageQuery(0, 1, null));
        return page.items().getFirst().occurrence().id();
    }

    private MvcResult upload(String base, Person owner, String name, byte[] content) throws Exception {
        var file = new MockMultipartFile("file", name, MediaType.APPLICATION_OCTET_STREAM_VALUE, content);
        var request =
                multipart(base + "/attachments").file(file).with(login(owner)).with(csrf());

        return mockMvc().perform(request).andReturn();
    }

    private MvcResult list(String base, Person owner) throws Exception {
        var request = get(base + "/attachments").with(login(owner));
        return perform(request);
    }

    private int removeStatus(String base, Person owner, UUID fileId) throws Exception {
        String path = base + "/attachments/" + fileId;
        var request = delete(path).with(login(owner)).with(csrf());
        MvcResult result = perform(request);

        return statusOf(result);
    }

    private int listSize(String base, Person owner) throws Exception {
        MvcResult result = list(base, owner);
        return json(result).size();
    }

    private String code(MvcResult result) throws Exception {
        JsonNode body = json(result);
        return body.path("code").asString();
    }

    private UUID fileId(MvcResult result) throws Exception {
        JsonNode body = json(result);
        String id = body.path("fileId").asString();

        return UUID.fromString(id);
    }

    private JsonNode json(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private Path contentPathOf(StorageProbe storage) {
        UUID key = storage.storedKeys().getLast();
        Path root = bean(FileProperties.class).root();

        return root.resolve(key.toString());
    }

    private long storedFiles(Person owner) {
        UUID id = owner.id().value();
        return jdbc().sql("select count(*) from stored_file where person_id = ?")
                .param(id)
                .query(Long.class)
                .single();
    }
}
