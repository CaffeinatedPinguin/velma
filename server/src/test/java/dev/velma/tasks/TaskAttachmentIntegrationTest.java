package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.files.FileError;
import dev.velma.files.FileProperties;
import dev.velma.files.FileService;
import dev.velma.files.FileTypes;
import dev.velma.files.FileUpload;
import dev.velma.files.StoredFile;
import dev.velma.identity.Person;
import dev.velma.testsupport.HttpSessionClient;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.StorageProbe;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TaskAttachmentIntegrationTest extends SecurityIntegrationTest {

    private static final String TASKS_PATH = "/api/v1/tasks";

    private static final String TASK_PATH = TASKS_PATH + "/{id}";

    private static final String ATTACHMENTS_PATH = TASK_PATH + "/attachments";

    private static final String ATTACHMENT_PATH = ATTACHMENTS_PATH + "/{fileId}";

    private static final String FILES_PATH = "/api/v1/files/";

    private static final long WAIT_SECONDS = 120;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final Set<String> ATTACHMENT_FIELDS =
            Set.of("fileId", "name", "contentType", "sizeBytes", "createdAt");

    private static final byte[] PDF = "%PDF-1.4\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);

    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x01};

    private static final byte[] HTML =
            "<!doctype html><html><body>attack</body></html>".getBytes(StandardCharsets.UTF_8);

    private static final byte[] SVG =
            "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>".getBytes(StandardCharsets.UTF_8);

    private static final int SMALL_LIMIT_BYTES = 1024;

    @LocalServerPort
    private int port;

    @Test
    void uploadsListsDownloadsAndDetachesAnAttachment() throws Exception {
        // given
        Person owner = person("task-attachment-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        StorageProbe storage = storage();
        String fileName = "faktura końcowa.pdf";

        // when
        MvcResult uploaded = callUpload(owner, taskId, fileName, PDF);

        // then
        JsonNode uploadedJson = bodyJson(uploaded);
        String fileIdText = text(uploadedJson, "fileId");
        UUID fileId = UUID.fromString(fileIdText);
        assertStatus(uploaded, 201);
        assertThat(fieldNames(uploadedJson)).isEqualTo(ATTACHMENT_FIELDS);
        assertThat(headerOf(uploaded, HttpHeaders.LOCATION))
                .isEqualTo(TASKS_PATH + "/" + taskId + "/attachments/" + fileIdText);

        assertThat(text(uploadedJson, "name")).isEqualTo(fileName);
        assertThat(text(uploadedJson, "contentType")).isEqualTo(FileTypes.PDF);
        long uploadedSize = uploadedJson.path("sizeBytes").asLong();
        assertThat(uploadedSize).isEqualTo(PDF.length);
        assertThat(text(uploadedJson, "createdAt")).isNotBlank();
        MvcResult listed = callList(owner, taskId);
        JsonNode list = bodyJson(listed);
        assertStatus(listed, 200);
        assertThat(list.size()).isEqualTo(1);
        JsonNode listedItem = list.path(0);
        assertThat(fieldNames(listedItem)).isEqualTo(ATTACHMENT_FIELDS);
        assertThat(text(listedItem, "fileId")).isEqualTo(fileIdText);
        assertThat(attachmentLinks(taskId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(storage.storedKeys()).hasSize(1);
        Path contentPath = contentPathOf(storage);
        assertThat(contentPath).exists();
        HttpResponse<byte[]> download = download(owner, fileId);
        assertThat(download.statusCode()).isEqualTo(200);
        assertThat(download.body()).isEqualTo(PDF);
        String disposition =
                download.headers().firstValue(HttpHeaders.CONTENT_DISPOSITION).orElseThrow();

        assertThat(disposition).startsWith("attachment").contains("filename*=UTF-8''");
        String contentTypeOptions =
                download.headers().firstValue("X-Content-Type-Options").orElseThrow();

        assertThat(contentTypeOptions).isEqualTo("nosniff");
        String contentSecurityPolicy =
                download.headers().firstValue("Content-Security-Policy").orElseThrow();

        assertThat(contentSecurityPolicy).isEqualTo("sandbox allow-downloads");

        // when
        MvcResult deleted = callDelete(owner, taskId, fileId);

        // then
        assertStatus(deleted, 204);
        MvcResult listedAfterDelete = callList(owner, taskId);
        JsonNode listAfterDelete = bodyJson(listedAfterDelete);
        assertThat(listAfterDelete.size()).isZero();
        assertThat(attachmentLinks(taskId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertThat(contentPath).doesNotExist();
        HttpResponse<byte[]> missingDownload = download(owner, fileId);
        assertThat(missingDownload.statusCode()).isEqualTo(404);
    }

    @Test
    void anArchivedTaskRefusesUploadsButAllowsListDownloadAndDelete() throws Exception {
        // given
        Person owner = person("task-attachment-archive-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        StorageProbe storage = storage();
        UUID firstFileId = uploadedFileId(callUpload(owner, taskId, "scan.png", PNG));
        Path firstContent = contentPathOf(storage);
        assertStatus(callArchive(owner, taskId), 200);

        // when
        MvcResult upload = callUpload(owner, taskId, "second.png", PNG);

        // then
        assertStatus(upload, 409);
        assertText(bodyJson(upload), "code", TaskError.TASK_ARCHIVED.getCode());
        assertThat(attachmentLinks(taskId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(storage.storedKeys()).hasSize(1);
        assertThat(firstContent).exists();
        MvcResult listed = callList(owner, taskId);
        JsonNode archivedList = bodyJson(listed);
        assertStatus(listed, 200);
        assertThat(archivedList.size()).isEqualTo(1);
        HttpResponse<byte[]> archivedDownload = download(owner, firstFileId);
        assertThat(archivedDownload.body()).isEqualTo(PNG);
        assertStatus(callDelete(owner, taskId, firstFileId), 204);
        assertThat(attachmentLinks(taskId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertThat(firstContent).doesNotExist();
    }

    @Test
    void foreignOrMissingTasksAndUnlinkedFilesAreNotFound() throws Exception {
        // given
        Person owner = person("task-attachment-owner-" + UUID.randomUUID());
        Person other = person("task-attachment-other-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        UUID otherTaskId = taskOf(owner).id();
        StorageProbe storage = storage();
        UUID fileId = uploadedFileId(callUpload(owner, taskId, "scan.png", PNG));
        UUID otherFileId = uploadedFileId(callUpload(owner, otherTaskId, "other.png", PNG));
        UUID missingTask = UUID.randomUUID();
        UUID missingFile = UUID.randomUUID();

        // when
        MvcResult foreignList = callList(other, taskId);
        MvcResult foreignUpload = callUpload(other, taskId, "x.png", PNG);
        MvcResult foreignDelete = callDelete(other, taskId, fileId);
        MvcResult missingList = callList(owner, missingTask);
        MvcResult missingUpload = callUpload(owner, missingTask, "x.png", PNG);
        MvcResult missingDelete = callDelete(owner, missingTask, fileId);
        MvcResult unlinkedDelete = callDelete(owner, taskId, otherFileId);
        MvcResult unknownFileDelete = callDelete(owner, taskId, missingFile);

        // then
        assertStatus(foreignList, 404);
        assertStatus(foreignUpload, 404);
        assertText(bodyJson(foreignUpload), "code", TaskError.TASK_NOT_FOUND.getCode());
        assertStatus(foreignDelete, 404);
        assertStatus(missingList, 404);
        assertStatus(missingUpload, 404);
        assertStatus(missingDelete, 404);
        assertStatus(unlinkedDelete, 404);
        assertText(bodyJson(unlinkedDelete), "code", CommonError.NOT_FOUND.getCode());
        assertStatus(unknownFileDelete, 404);
        assertThat(attachmentLinks(taskId)).isEqualTo(1L);
        assertThat(attachmentLinks(otherTaskId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(2L);
        assertThat(storage.storedKeys()).hasSize(2);
        HttpResponse<byte[]> firstDownload = download(owner, fileId);
        HttpResponse<byte[]> secondDownload = download(owner, otherFileId);
        assertThat(firstDownload.statusCode()).isEqualTo(200);
        assertThat(firstDownload.body()).isEqualTo(PNG);
        assertThat(secondDownload.statusCode()).isEqualTo(200);
        assertThat(secondDownload.body()).isEqualTo(PNG);
        MvcResult listedOther = callList(owner, otherTaskId);
        JsonNode otherList = bodyJson(listedOther);
        assertStatus(listedOther, 200);
        assertThat(otherList.size()).isEqualTo(1);
        JsonNode otherItem = otherList.path(0);
        assertThat(text(otherItem, "fileId")).isEqualTo(otherFileId.toString());
    }

    @Test
    void limitsTypesAndNamesFollowTheSharedFileRules() throws Exception {
        // given
        Person owner = person("task-attachment-rules-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        StorageProbe storage = storage();
        byte[] oversized = new byte[SMALL_LIMIT_BYTES + 1];
        System.arraycopy(PNG, 0, oversized, 0, PNG.length);

        // when
        MvcResult tooLarge = callUpload(owner, taskId, "big.png", oversized);
        MvcResult html = callUpload(owner, taskId, "x.png", HTML);
        MvcResult svg = callUpload(owner, taskId, "x.txt", SVG);
        MvcResult traversal = callUpload(owner, taskId, "../../etc/passwd.png", PNG);

        // then
        assertStatus(tooLarge, 413);
        assertText(bodyJson(tooLarge), "code", FileError.FILE_TOO_LARGE.getCode());
        assertStatus(html, 400);
        assertText(bodyJson(html), "code", FileError.FILE_TYPE_NOT_ALLOWED.getCode());
        assertStatus(svg, 400);
        assertText(bodyJson(svg), "code", FileError.FILE_TYPE_NOT_ALLOWED.getCode());
        assertStatus(traversal, 400);
        assertText(bodyJson(traversal), "code", FileError.FILE_NAME_INVALID.getCode());
        assertThat(attachmentLinks(taskId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertThat(storage.storedKeys()).isEmpty();
    }

    @Test
    void deletingATaskDeletesAttachmentLinksAndFiles() throws Exception {
        // given
        Person owner = person("task-attachment-delete-task-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        UUID otherTaskId = taskOf(owner).id();
        StorageProbe storage = storage();
        UUID firstFile = uploadedFileId(callUpload(owner, taskId, "one.png", PNG));
        Path firstContent = contentPathOf(storage);
        UUID secondFile = uploadedFileId(callUpload(owner, taskId, "two.png", PNG));
        Path secondContent = contentPathOf(storage);
        UUID otherFile = uploadedFileId(callUpload(owner, otherTaskId, "other.png", PNG));
        Path otherContent = contentPathOf(storage);

        // when
        MvcResult deletion = callDeleteTask(owner, taskId);

        // then
        assertStatus(deletion, 204);
        assertThat(attachmentLinks(taskId)).isZero();
        assertThat(attachmentLinks(otherTaskId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(firstContent).doesNotExist();
        assertThat(secondContent).doesNotExist();
        assertThat(otherContent).exists();
        HttpResponse<byte[]> firstDownload = download(owner, firstFile);
        HttpResponse<byte[]> secondDownload = download(owner, secondFile);
        HttpResponse<byte[]> otherDownload = download(owner, otherFile);
        assertThat(firstDownload.statusCode()).isEqualTo(404);
        assertThat(secondDownload.statusCode()).isEqualTo(404);
        assertThat(otherDownload.body()).isEqualTo(PNG);
    }

    @Test
    void aRolledBackTaskDeleteKeepsAttachmentsAndARetryRemovesThem() throws Exception {
        // given
        Person owner = person("task-attachment-delete-rollback-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        StorageProbe storage = storage();
        UUID firstFile = uploadedFileId(callUpload(owner, taskId, "one.png", PNG));
        Path firstContent = contentPathOf(storage);
        UUID secondFile = uploadedFileId(callUpload(owner, taskId, "two.png", PNG));
        Path secondContent = contentPathOf(storage);
        TransactionTemplate transaction = new TransactionTemplate(bean(PlatformTransactionManager.class));

        // when
        assertThatThrownBy(() -> transaction.executeWithoutResult(status -> {
                    bean(TaskService.class).delete(owner.id(), taskId);
                    throw new IllegalStateException("rollback");
                }))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("rollback");

        // then
        assertStatus(callGetTask(owner, taskId), 200);
        assertThat(attachmentLinks(taskId)).isEqualTo(2L);
        assertThat(storedFiles(owner)).isEqualTo(2L);
        assertThat(firstContent).exists();
        assertThat(secondContent).exists();
        HttpResponse<byte[]> firstRemaining = download(owner, firstFile);
        HttpResponse<byte[]> secondRemaining = download(owner, secondFile);
        assertThat(firstRemaining.statusCode()).isEqualTo(200);
        assertThat(secondRemaining.statusCode()).isEqualTo(200);
        assertThat(firstRemaining.body()).isEqualTo(PNG);
        assertThat(secondRemaining.body()).isEqualTo(PNG);

        // when
        MvcResult deletion = callDeleteTask(owner, taskId);

        // then
        assertStatus(deletion, 204);
        assertThat(attachmentLinks(taskId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertThat(firstContent).doesNotExist();
        assertThat(secondContent).doesNotExist();
        HttpResponse<byte[]> firstDownload = download(owner, firstFile);
        HttpResponse<byte[]> secondDownload = download(owner, secondFile);
        assertThat(firstDownload.statusCode()).isEqualTo(404);
        assertThat(secondDownload.statusCode()).isEqualTo(404);
    }

    @Test
    void concurrentArchiveAndUploadNeverLeavesOrphans() throws Exception {
        // given
        Person owner = person("task-attachment-race-archive-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        StorageProbe storage = storage();
        GatedInputStream content = new GatedInputStream(PNG);
        ExecutorService executor = Executors.newSingleThreadExecutor();

        // when
        Future<TaskAttachment> upload;
        try {
            upload = executor.submit(() ->
                    bean(TaskAttachmentService.class).upload(owner.id(), taskId, new FileUpload("scan.png", content)));

            assertThat(content.awaitReadStarted(WAIT_SECONDS)).isTrue();
            assertStatus(callArchive(owner, taskId), 200);
            content.release();
            ExecutionException failure = uploadFailure(upload);
            assertThat(failure.getCause())
                    .isInstanceOfSatisfying(
                            ApiException.class,
                            exception -> assertThat(exception.getErrorCode()).isEqualTo(TaskError.TASK_ARCHIVED));
        } finally {
            content.release();
            executor.shutdownNow();
        }

        // then
        assertThat(attachmentLinks(taskId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertNoStoredContent(storage);
        MvcResult listed = callList(owner, taskId);
        JsonNode list = bodyJson(listed);
        assertThat(list.size()).isZero();
    }

    @Test
    void concurrentDeleteAndUploadNeverLeavesOrphans() throws Exception {
        // given
        Person owner = person("task-attachment-race-delete-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        StorageProbe storage = storage();
        GatedInputStream content = new GatedInputStream(PNG);
        ExecutorService executor = Executors.newSingleThreadExecutor();

        // when
        Future<TaskAttachment> upload;
        try {
            upload = executor.submit(() ->
                    bean(TaskAttachmentService.class).upload(owner.id(), taskId, new FileUpload("scan.png", content)));

            assertThat(content.awaitReadStarted(WAIT_SECONDS)).isTrue();
            assertStatus(callDeleteTask(owner, taskId), 204);
            content.release();
            ExecutionException failure = uploadFailure(upload);
            assertThat(failure.getCause())
                    .isInstanceOfSatisfying(
                            ApiException.class,
                            exception -> assertThat(exception.getErrorCode()).isEqualTo(TaskError.TASK_NOT_FOUND));
        } finally {
            content.release();
            executor.shutdownNow();
        }

        // then
        assertThat(attachmentLinks(taskId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertNoStoredContent(storage);
        assertStatus(callGetTask(owner, taskId), 404);
    }

    @Test
    void aRolledBackDetachLeavesFileAvailable() throws Exception {
        // given
        Person owner = person("task-attachment-rollback-" + UUID.randomUUID());
        UUID taskId = taskOf(owner).id();
        StorageProbe storage = storage();
        UUID fileId = uploadedFileId(callUpload(owner, taskId, "scan.png", PNG));
        Path contentPath = contentPathOf(storage);
        FileService files = bean(FileService.class);
        StoredFile stored = files.find(owner.id(), fileId).orElseThrow();

        // when
        assertThatThrownBy(() -> files.detach(owner.id(), stored, () -> {
                    jdbc().sql("delete from task_attachment where task_id = ? and file_id = ?")
                            .param(taskId)
                            .param(fileId)
                            .update();

                    throw new IllegalStateException("rollback");
                }))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("rollback");

        // then
        assertThat(attachmentLinks(taskId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(contentPath).exists();
        MvcResult listed = callList(owner, taskId);
        JsonNode list = bodyJson(listed);
        assertThat(list.size()).isEqualTo(1);
        HttpResponse<byte[]> download = download(owner, fileId);
        assertThat(download.statusCode()).isEqualTo(200);
        assertThat(download.body()).isEqualTo(PNG);
    }

    private Task taskOf(Person owner) {
        TaskDraft draft = new TaskDraft(
                "Zadanie", null, TaskPriority.NONE, null, List.of(), null, null, null, null, null, null, null);

        return bean(TaskService.class).create(owner.id(), draft);
    }

    private StorageProbe storage() {
        StorageProbe storage = bean(StorageProbe.class);
        storage.reset();

        return storage;
    }

    private Path contentPathOf(StorageProbe storage) {
        UUID key = storage.storedKeys().getLast();
        return bean(FileProperties.class).root().resolve(key.toString());
    }

    private void assertNoStoredContent(StorageProbe storage) {
        Path root = bean(FileProperties.class).root();
        for (UUID key : storage.storedKeys()) {
            String keyText = key.toString();
            Path storedPath = root.resolve(keyText);
            assertThat(storedPath).doesNotExist();
        }
    }

    private long attachmentLinks(UUID taskId) {
        return jdbc().sql("select count(*) from task_attachment where task_id = ?")
                .param(taskId)
                .query(Long.class)
                .single();
    }

    private long storedFiles(Person owner) {
        UUID ownerId = owner.id().value();
        return jdbc().sql("select count(*) from stored_file where person_id = ?")
                .param(ownerId)
                .query(Long.class)
                .single();
    }

    private MvcResult callUpload(Person owner, UUID taskId, String fileName, byte[] content) throws Exception {
        String path = ATTACHMENTS_PATH.replace("{id}", taskId.toString());
        MockMultipartFile file =
                new MockMultipartFile("file", fileName, MediaType.APPLICATION_OCTET_STREAM_VALUE, content);

        var request = multipart(path).file(file).with(login(owner)).with(csrf());
        return mockMvc().perform(request).andReturn();
    }

    private MvcResult callList(Person owner, UUID taskId) throws Exception {
        String path = ATTACHMENTS_PATH.replace("{id}", taskId.toString());
        MockHttpServletRequestBuilder request = get(path).with(login(owner));

        return perform(request);
    }

    private MvcResult callDelete(Person owner, UUID taskId, UUID fileId) throws Exception {
        String path = ATTACHMENT_PATH.replace("{id}", taskId.toString()).replace("{fileId}", fileId.toString());
        MockHttpServletRequestBuilder request = delete(path).with(login(owner)).with(csrf());

        return perform(request);
    }

    private MvcResult callArchive(Person owner, UUID taskId) throws Exception {
        String path = TASKS_PATH + "/" + taskId + "/archive";
        MockHttpServletRequestBuilder request = post(path).with(login(owner)).with(csrf());

        return perform(request);
    }

    private MvcResult callDeleteTask(Person owner, UUID taskId) throws Exception {
        String path = TASK_PATH.replace("{id}", taskId.toString());
        MockHttpServletRequestBuilder request = delete(path).with(login(owner)).with(csrf());

        return perform(request);
    }

    private MvcResult callGetTask(Person owner, UUID taskId) throws Exception {
        String path = TASK_PATH.replace("{id}", taskId.toString());
        MockHttpServletRequestBuilder request = get(path).with(login(owner));

        return perform(request);
    }

    private UUID uploadedFileId(MvcResult uploaded) throws Exception {
        assertStatus(uploaded, 201);
        JsonNode body = bodyJson(uploaded);
        String fileIdText = text(body, "fileId");

        return UUID.fromString(fileIdText);
    }

    private HttpResponse<byte[]> download(Person owner, UUID fileId) throws Exception {
        String cookie = authenticatedCookie(owner);
        return new HttpSessionClient(port).getBytes(FILES_PATH + fileId, cookie);
    }

    private JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    private static Set<String> fieldNames(JsonNode node) {
        Set<String> names = new HashSet<>();
        node.propertyNames().forEach(names::add);

        return names;
    }

    private static void assertStatus(MvcResult result, int expected) {
        assertThat(statusOf(result)).isEqualTo(expected);
    }

    private static void assertText(JsonNode node, String field, String expected) {
        String value = node.path(field).asString();
        assertThat(value).as(field).isEqualTo(expected);
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    private static ExecutionException uploadFailure(Future<TaskAttachment> upload) {
        try {
            upload.get(WAIT_SECONDS, TimeUnit.SECONDS);
            throw new AssertionError("The upload should have failed.");
        } catch (ExecutionException exception) {
            return exception;
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new AssertionError("Interrupted while waiting for the upload.", exception);
        } catch (java.util.concurrent.TimeoutException exception) {
            throw new AssertionError("The upload did not finish in time.", exception);
        }
    }

    private static final class GatedInputStream extends InputStream {

        private final InputStream delegate;

        private final CountDownLatch readStarted = new CountDownLatch(1);

        private final CountDownLatch release = new CountDownLatch(1);

        private GatedInputStream(byte[] content) {
            this.delegate = new ByteArrayInputStream(content);
        }

        @Override
        public int read() throws IOException {
            awaitRelease();
            return delegate.read();
        }

        @Override
        public int read(byte[] buffer, int offset, int length) throws IOException {
            awaitRelease();
            return delegate.read(buffer, offset, length);
        }

        private void awaitRelease() {
            readStarted.countDown();
            try {
                if (!release.await(WAIT_SECONDS, TimeUnit.SECONDS)) {
                    throw new IllegalStateException("Timed out waiting for the test to release the upload.");
                }
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException("Interrupted while waiting for the test.", exception);
            }
        }

        private boolean awaitReadStarted(long seconds) throws InterruptedException {
            return readStarted.await(seconds, TimeUnit.SECONDS);
        }

        private void release() {
            release.countDown();
        }
    }
}
