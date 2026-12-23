package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.files.FileError;
import dev.velma.files.FileProperties;
import dev.velma.files.FileService;
import dev.velma.files.FileTypes;
import dev.velma.files.FileUpload;
import dev.velma.files.StoredFile;
import dev.velma.identity.Person;
import dev.velma.testsupport.HttpSessionClient;
import dev.velma.testsupport.StorageProbe;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.jspecify.annotations.Nullable;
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

class NoteAttachmentIntegrationTest extends NoteTestSupport {

    private static final String ATTACHMENTS_PATH = NOTES_PATH + "/{id}/attachments";

    private static final String ATTACHMENT_PATH = ATTACHMENTS_PATH + "/{fileId}";

    private static final String FILES_PATH = "/api/v1/files/";

    private static final String LISTS_PATH = "/api/v1/note-lists";

    private static final long WAIT_SECONDS = 120;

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
        Person owner = person("attachment-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Notatka", "Treść"));
        StorageProbe storage = storage();
        String fileName = "faktura końcowa.pdf";

        // when
        MvcResult uploaded = callUpload(owner, noteId, fileName, PDF);

        // then
        JsonNode uploadedJson = bodyJson(uploaded);
        String fileIdText = text(uploadedJson, "fileId");
        UUID fileId = UUID.fromString(fileIdText);
        assertStatus(uploaded, 201);
        assertThat(headerOf(uploaded, HttpHeaders.LOCATION))
                .isEqualTo(NOTES_PATH + "/" + noteId + "/attachments/" + fileIdText);

        assertThat(text(uploadedJson, "name")).isEqualTo(fileName);
        assertThat(text(uploadedJson, "contentType")).isEqualTo(FileTypes.PDF);
        long uploadedSize = uploadedJson.path("sizeBytes").asLong();
        assertThat(uploadedSize).isEqualTo(PDF.length);
        assertThat(text(uploadedJson, "createdAt")).isNotBlank();
        MvcResult listed = callList(owner, noteId);
        JsonNode list = bodyJson(listed);
        assertStatus(listed, 200);
        assertThat(list.size()).isEqualTo(1);
        JsonNode listedItem = list.path(0);
        String listedFileId = text(listedItem, "fileId");
        assertThat(listedFileId).isEqualTo(fileIdText);
        assertThat(attachmentLinks(noteId)).isEqualTo(1L);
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
        MvcResult deleted = callDelete(owner, noteId, fileId);

        // then
        assertStatus(deleted, 204);
        MvcResult listedAfterDelete = callList(owner, noteId);
        JsonNode listAfterDelete = bodyJson(listedAfterDelete);
        assertThat(listAfterDelete.size()).isZero();
        assertThat(attachmentLinks(noteId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertThat(contentPath).doesNotExist();
        HttpResponse<byte[]> missingDownload = download(owner, fileId);
        assertThat(missingDownload.statusCode()).isEqualTo(404);
    }

    @Test
    void anArchivedNoteRefusesUploadsButAllowsListDownloadAndDelete() throws Exception {
        // given
        Person owner = person("attachment-archive-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Stara", "Treść"));
        StorageProbe storage = storage();
        UUID firstFileId = uploadedFileId(callUpload(owner, noteId, "scan.png", PNG));
        Path firstContent = contentPathOf(storage);
        assertStatus(callPatch(owner, noteId, "{\"archived\":true}"), 200);

        // when
        MvcResult upload = callUpload(owner, noteId, "second.png", PNG);

        // then
        assertStatus(upload, 409);
        assertText(bodyJson(upload), "code", NoteError.NOTE_ARCHIVED.getCode());
        assertThat(attachmentLinks(noteId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(storage.storedKeys()).hasSize(1);
        assertThat(firstContent).exists();
        MvcResult listed = callList(owner, noteId);
        JsonNode archivedList = bodyJson(listed);
        assertStatus(listed, 200);
        assertThat(archivedList.size()).isEqualTo(1);
        HttpResponse<byte[]> archivedDownload = download(owner, firstFileId);
        assertThat(archivedDownload.body()).isEqualTo(PNG);
        assertStatus(callDelete(owner, noteId, firstFileId), 204);
        assertThat(attachmentLinks(noteId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertThat(firstContent).doesNotExist();
    }

    @Test
    void foreignOrMissingNotesAndUnlinkedFilesAreNotFound() throws Exception {
        // given
        Person owner = person("attachment-owner-" + UUID.randomUUID());
        Person other = person("attachment-other-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Moja", "Treść"));
        UUID otherNoteId = uuidOf(createNote(owner, "Druga", "Treść"));
        StorageProbe storage = storage();
        UUID fileId = uploadedFileId(callUpload(owner, noteId, "scan.png", PNG));
        UUID otherFileId = uploadedFileId(callUpload(owner, otherNoteId, "other.png", PNG));
        Path fileContent = contentPathOf(storage);
        UUID missingNote = UUID.randomUUID();
        UUID missingFile = UUID.randomUUID();

        // when
        MvcResult foreignList = callList(other, noteId);
        MvcResult foreignUpload = callUpload(other, noteId, "x.png", PNG);
        MvcResult foreignDelete = callDelete(other, noteId, fileId);
        MvcResult missingList = callList(owner, missingNote);
        MvcResult missingUpload = callUpload(owner, missingNote, "x.png", PNG);
        MvcResult missingDelete = callDelete(owner, missingNote, fileId);
        MvcResult unlinkedDelete = callDelete(owner, noteId, otherFileId);
        MvcResult unknownFileDelete = callDelete(owner, noteId, missingFile);

        // then
        assertStatus(foreignList, 404);
        assertStatus(foreignUpload, 404);
        assertText(bodyJson(foreignUpload), "code", NoteError.NOTE_NOT_FOUND.getCode());
        assertStatus(foreignDelete, 404);
        assertStatus(missingList, 404);
        assertStatus(missingUpload, 404);
        assertStatus(missingDelete, 404);
        assertStatus(unlinkedDelete, 404);
        assertText(bodyJson(unlinkedDelete), "code", CommonError.NOT_FOUND.getCode());
        assertStatus(unknownFileDelete, 404);
        assertThat(attachmentLinks(noteId)).isEqualTo(1L);
        assertThat(attachmentLinks(otherNoteId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(2L);
        assertThat(fileContent).exists();
        HttpResponse<byte[]> firstDownload = download(owner, fileId);
        HttpResponse<byte[]> secondDownload = download(owner, otherFileId);
        assertThat(firstDownload.body()).isEqualTo(PNG);
        assertThat(secondDownload.body()).isEqualTo(PNG);
    }

    @Test
    void limitsTypesAndNamesFollowTheSharedFileRules() throws Exception {
        // given
        Person owner = person("attachment-rules-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Notatka", "Treść"));
        StorageProbe storage = storage();
        byte[] oversized = new byte[SMALL_LIMIT_BYTES + 1];
        System.arraycopy(PNG, 0, oversized, 0, PNG.length);

        // when
        MvcResult tooLarge = callUpload(owner, noteId, "big.png", oversized);
        MvcResult html = callUpload(owner, noteId, "x.png", HTML);
        MvcResult svg = callUpload(owner, noteId, "x.txt", SVG);
        MvcResult traversal = callUpload(owner, noteId, "../../etc/passwd.png", PNG);

        // then
        assertStatus(tooLarge, 413);
        assertText(bodyJson(tooLarge), "code", FileError.FILE_TOO_LARGE.getCode());
        assertStatus(html, 400);
        assertText(bodyJson(html), "code", FileError.FILE_TYPE_NOT_ALLOWED.getCode());
        assertStatus(svg, 400);
        assertText(bodyJson(svg), "code", FileError.FILE_TYPE_NOT_ALLOWED.getCode());
        assertStatus(traversal, 400);
        assertText(bodyJson(traversal), "code", FileError.FILE_NAME_INVALID.getCode());
        assertThat(attachmentLinks(noteId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertThat(storage.storedKeys()).isEmpty();
    }

    @Test
    void movingANoteBetweenListsAndInboxKeepsAttachments() throws Exception {
        // given
        Person owner = person("attachment-move-" + UUID.randomUUID());
        UUID firstList = uuidOf(createList(owner, "Pierwsza"));
        UUID secondList = uuidOf(createList(owner, "Druga"));
        UUID noteId = uuidOf(createNote(owner, "Notatka", "Treść"));
        StorageProbe storage = storage();
        UUID fileId = uploadedFileId(callUpload(owner, noteId, "scan.png", PNG));
        ShadowAttachment before = readAttachment(owner, noteId, fileId);
        Path contentPath = contentPathOf(storage);

        // when
        MvcResult movedToList = moveNote(owner, noteId, firstList);
        ShadowAttachment afterList = readAttachment(owner, noteId, fileId);
        HttpResponse<byte[]> downloadInList = download(owner, fileId);
        MvcResult movedToOtherList = moveNote(owner, noteId, secondList);
        HttpResponse<byte[]> downloadInOtherList = download(owner, fileId);
        MvcResult movedToInbox = moveNote(owner, noteId, null);
        ShadowAttachment afterInbox = readAttachment(owner, noteId, fileId);
        HttpResponse<byte[]> downloadInInbox = download(owner, fileId);

        // then
        assertStatus(movedToList, 200);
        assertStatus(movedToOtherList, 200);
        assertStatus(movedToInbox, 200);
        assertThat(afterList.parentNoteId()).isEqualTo(noteId);
        assertThat(afterList.fileId()).isEqualTo(fileId);
        assertThat(afterList.name()).isEqualTo(before.name());
        assertThat(afterList.sizeBytes()).isEqualTo(before.sizeBytes());
        assertThat(afterInbox).isEqualTo(before);
        assertThat(downloadInList.statusCode()).isEqualTo(200);
        assertThat(downloadInList.body()).isEqualTo(PNG);
        assertThat(downloadInOtherList.statusCode()).isEqualTo(200);
        assertThat(downloadInOtherList.body()).isEqualTo(PNG);
        assertThat(downloadInInbox.statusCode()).isEqualTo(200);
        assertThat(downloadInInbox.body()).isEqualTo(PNG);
        assertThat(attachmentLinks(noteId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(contentPath).exists();
    }

    @Test
    void deletingANoteDeletesAttachmentLinksAndFiles() throws Exception {
        // given
        Person owner = person("attachment-delete-note-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Usuwana", "Treść"));
        UUID otherNoteId = uuidOf(createNote(owner, "Zostaje", "Treść"));
        StorageProbe storage = storage();
        UUID firstFile = uploadedFileId(callUpload(owner, noteId, "one.png", PNG));
        Path firstContent = contentPathOf(storage);
        UUID secondFile = uploadedFileId(callUpload(owner, noteId, "two.png", PNG));
        Path secondContent = contentPathOf(storage);
        UUID otherFile = uploadedFileId(callUpload(owner, otherNoteId, "other.png", PNG));
        Path otherContent = contentPathOf(storage);

        // when
        MvcResult deletion = callDelete(owner, noteId);

        // then
        assertStatus(deletion, 204);
        assertThat(attachmentLinks(noteId)).isZero();
        assertThat(attachmentLinks(otherNoteId)).isEqualTo(1L);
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
    void aRolledBackNoteDeleteKeepsAttachmentsAndARetryRemovesThem() throws Exception {
        // given
        Person owner = person("attachment-delete-rollback-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Usuwana", "Treść"));
        StorageProbe storage = storage();
        UUID firstFile = uploadedFileId(callUpload(owner, noteId, "one.png", PNG));
        Path firstContent = contentPathOf(storage);
        UUID secondFile = uploadedFileId(callUpload(owner, noteId, "two.png", PNG));
        Path secondContent = contentPathOf(storage);
        TransactionTemplate transaction = new TransactionTemplate(bean(PlatformTransactionManager.class));

        // when
        assertThatThrownBy(() -> transaction.executeWithoutResult(status -> {
                    noteService().delete(owner.id(), noteId);
                    throw new IllegalStateException("rollback");
                }))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("rollback");

        // then
        assertStatus(callGet(owner, noteId), 200);
        assertThat(attachmentLinks(noteId)).isEqualTo(2L);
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
        MvcResult deletion = callDelete(owner, noteId);

        // then
        assertStatus(deletion, 204);
        assertThat(attachmentLinks(noteId)).isZero();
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
        Person owner = person("attachment-race-archive-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Wyścig", "Treść"));
        StorageProbe storage = storage();
        GatedInputStream content = new GatedInputStream(PNG);
        ExecutorService executor = Executors.newSingleThreadExecutor();

        // when
        Future<NoteAttachment> upload;
        try {
            upload = executor.submit(() ->
                    bean(NoteAttachmentService.class).upload(owner.id(), noteId, new FileUpload("scan.png", content)));

            assertThat(content.awaitReadStarted(WAIT_SECONDS)).isTrue();
            assertStatus(callPatch(owner, noteId, "{\"archived\":true}"), 200);
            content.release();
            ExecutionException failure = uploadFailure(upload);
            assertThat(failure.getCause())
                    .isInstanceOfSatisfying(
                            ApiException.class,
                            exception -> assertThat(exception.getErrorCode()).isEqualTo(NoteError.NOTE_ARCHIVED));
        } finally {
            content.release();
            executor.shutdownNow();
        }

        // then
        assertThat(attachmentLinks(noteId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertNoStoredContent(storage);
        MvcResult listed = callList(owner, noteId);
        JsonNode list = bodyJson(listed);
        assertThat(list.size()).isZero();
    }

    @Test
    void concurrentDeleteAndUploadNeverLeavesOrphans() throws Exception {
        // given
        Person owner = person("attachment-race-delete-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Wyścig", "Treść"));
        StorageProbe storage = storage();
        GatedInputStream content = new GatedInputStream(PNG);
        ExecutorService executor = Executors.newSingleThreadExecutor();

        // when
        Future<NoteAttachment> upload;
        try {
            upload = executor.submit(() ->
                    bean(NoteAttachmentService.class).upload(owner.id(), noteId, new FileUpload("scan.png", content)));

            assertThat(content.awaitReadStarted(WAIT_SECONDS)).isTrue();
            assertStatus(callDelete(owner, noteId), 204);
            content.release();
            ExecutionException failure = uploadFailure(upload);
            assertThat(failure.getCause())
                    .isInstanceOfSatisfying(
                            ApiException.class,
                            exception -> assertThat(exception.getErrorCode()).isEqualTo(NoteError.NOTE_NOT_FOUND));
        } finally {
            content.release();
            executor.shutdownNow();
        }

        // then
        assertThat(attachmentLinks(noteId)).isZero();
        assertThat(storedFiles(owner)).isZero();
        assertNoStoredContent(storage);
        assertStatus(callGet(owner, noteId), 404);
    }

    @Test
    void aRolledBackDetachLeavesFileAvailable() throws Exception {
        // given
        Person owner = person("attachment-rollback-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, "Notatka", "Treść"));
        StorageProbe storage = storage();
        UUID fileId = uploadedFileId(callUpload(owner, noteId, "scan.png", PNG));
        Path contentPath = contentPathOf(storage);
        FileService files = bean(FileService.class);
        StoredFile stored = files.find(owner.id(), fileId).orElseThrow();

        // when
        assertThatThrownBy(() -> files.detach(owner.id(), stored, () -> {
                    jdbc().sql("delete from note_attachment where note_id = ? and file_id = ?")
                            .param(noteId)
                            .param(fileId)
                            .update();

                    throw new IllegalStateException("rollback");
                }))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("rollback");

        // then
        assertThat(attachmentLinks(noteId)).isEqualTo(1L);
        assertThat(storedFiles(owner)).isEqualTo(1L);
        assertThat(contentPath).exists();
        MvcResult listed = callList(owner, noteId);
        JsonNode list = bodyJson(listed);
        assertThat(list.size()).isEqualTo(1);
        HttpResponse<byte[]> download = download(owner, fileId);
        assertThat(download.statusCode()).isEqualTo(200);
        assertThat(download.body()).isEqualTo(PNG);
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

    private long attachmentLinks(UUID noteId) {
        return jdbc().sql("select count(*) from note_attachment where note_id = ?")
                .param(noteId)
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

    private MvcResult callUpload(Person owner, UUID noteId, String fileName, byte[] content) throws Exception {
        String path = ATTACHMENTS_PATH.replace("{id}", noteId.toString());
        MockMultipartFile file =
                new MockMultipartFile("file", fileName, MediaType.APPLICATION_OCTET_STREAM_VALUE, content);

        var request = multipart(path).file(file).with(login(owner)).with(csrf());
        return mockMvc().perform(request).andReturn();
    }

    private MvcResult callList(Person owner, UUID noteId) throws Exception {
        String path = ATTACHMENTS_PATH.replace("{id}", noteId.toString());
        MockHttpServletRequestBuilder request = get(path).with(login(owner));

        return perform(request);
    }

    private MvcResult callDelete(Person owner, UUID noteId, UUID fileId) throws Exception {
        String path = ATTACHMENT_PATH.replace("{id}", noteId.toString()).replace("{fileId}", fileId.toString());
        MockHttpServletRequestBuilder request = delete(path).with(login(owner)).with(csrf());

        return perform(request);
    }

    private UUID uploadedFileId(MvcResult uploaded) throws Exception {
        assertStatus(uploaded, 201);
        JsonNode body = bodyJson(uploaded);
        String fileIdText = text(body, "fileId");

        return UUID.fromString(fileIdText);
    }

    private ShadowAttachment readAttachment(Person owner, UUID noteId, UUID fileId) throws Exception {
        MvcResult listed = callList(owner, noteId);
        assertStatus(listed, 200);
        JsonNode list = bodyJson(listed);
        assertThat(list.size()).isEqualTo(1);
        JsonNode item = list.path(0);
        String itemFileId = text(item, "fileId");
        assertThat(itemFileId).isEqualTo(fileId.toString());
        UUID parsedFileId = UUID.fromString(itemFileId);
        String itemName = text(item, "name");
        long itemSize = item.path("sizeBytes").asLong();

        return new ShadowAttachment(noteId, parsedFileId, itemName, itemSize);
    }

    private HttpResponse<byte[]> download(Person owner, UUID fileId) throws Exception {
        String cookie = authenticatedCookie(owner);
        return new HttpSessionClient(port).getBytes(FILES_PATH + fileId, cookie);
    }

    private MvcResult moveNote(Person owner, UUID noteId, @Nullable UUID listId) throws Exception {
        String path = NOTES_PATH + "/" + noteId + "/list";
        String body = listId == null
                ? "{\"listId\":null}"
                : new Json().put("listId", listId).text();

        MockHttpServletRequestBuilder request = put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        return perform(request);
    }

    private JsonNode createList(Person owner, String name) throws Exception {
        String body = new Json().put("name", name).text();
        MockHttpServletRequestBuilder request = post(LISTS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        MvcResult result = perform(request);
        assertStatus(result, 201);

        return bodyJson(result);
    }

    private static ExecutionException uploadFailure(Future<NoteAttachment> upload) {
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

    private record ShadowAttachment(UUID parentNoteId, UUID fileId, String name, long sizeBytes) {}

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
