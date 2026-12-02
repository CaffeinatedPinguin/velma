package dev.velma.files;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.testsupport.HttpSessionClient;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.StorageProbe;
import java.io.ByteArrayInputStream;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;

class DownloadFileIntegrationTest extends SecurityIntegrationTest {

    private static final byte[] PDF = "%PDF-1.4\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);

    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x01};

    private static final String FILE_PATH = "/api/v1/files/";

    private static final String CONTENT_SECURITY_POLICY = "Content-Security-Policy";

    private static final String SANDBOX_POLICY = "sandbox allow-downloads";

    private static final String X_CONTENT_TYPE_OPTIONS = "X-Content-Type-Options";

    @LocalServerPort
    private int port;

    @Test
    void theOwnerDownloadsTheStoredBytesWithSafeHeaders() throws Exception {
        // given
        Person owner = person("download-owner-" + UUID.randomUUID());
        StoredFile file = attach(owner, "faktura końcowa.pdf", PDF);
        String cookie = cookie(owner);
        String path = path(file.id());

        // when
        HttpResponse<byte[]> response = http().getBytes(path, cookie);

        // then
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).isEqualTo(PDF);
        assertThat(header(response, HttpHeaders.CONTENT_DISPOSITION))
                .startsWith("attachment")
                .contains("filename*=UTF-8''");
        assertThat(header(response, X_CONTENT_TYPE_OPTIONS)).isEqualTo("nosniff");
        assertThat(header(response, CONTENT_SECURITY_POLICY)).isEqualTo(SANDBOX_POLICY);
        assertThat(header(response, HttpHeaders.CONTENT_TYPE)).isEqualTo(MediaType.APPLICATION_PDF_VALUE);
        assertThat(header(response, HttpHeaders.CONTENT_LENGTH)).isEqualTo(String.valueOf(PDF.length));
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("downloadCases")
    void everyDownloadIsAnAttachmentWithTheExactSandboxPolicy(
            String label, String uploadName, byte[] content, String storedType) throws Exception {
        // given
        Person owner = person("download-" + label + "-" + UUID.randomUUID());
        StoredFile file = attach(owner, uploadName, content);
        updateFile(file, storedType, uploadName);
        String cookie = cookie(owner);
        String path = path(file.id());
        String expectedType = FileTypes.isAllowed(storedType) ? storedType : MediaType.APPLICATION_OCTET_STREAM_VALUE;

        // when
        HttpResponse<byte[]> response = http().getBytes(path, cookie);

        // then
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).isEqualTo(content);
        assertThat(header(response, HttpHeaders.CONTENT_DISPOSITION))
                .startsWith("attachment")
                .contains("filename*=UTF-8''");
        assertThat(header(response, X_CONTENT_TYPE_OPTIONS)).isEqualTo("nosniff");
        assertThat(header(response, CONTENT_SECURITY_POLICY)).isEqualTo(SANDBOX_POLICY);
        assertThat(header(response, HttpHeaders.CONTENT_TYPE)).isEqualTo(expectedType);
        assertThat(header(response, HttpHeaders.CONTENT_LENGTH)).isEqualTo(String.valueOf(content.length));
    }

    static Stream<Arguments> downloadCases() {
        return Stream.of(
                Arguments.of("pdf", "faktura.pdf", PDF, FileTypes.PDF),
                Arguments.of("html", "scan.png", PNG, "text/html"),
                Arguments.of("svg", "scan.png", PNG, "image/svg+xml"));
    }

    @Test
    void aTypeOutsideTheAllowlistIsServedAsOctetStream() throws Exception {
        // given
        Person owner = person("download-type-" + UUID.randomUUID());
        StoredFile file = attach(owner, "scan.png", PNG);
        updateFile(file, "text/html", file.originalName());
        String cookie = cookie(owner);
        String path = path(file.id());

        // when
        HttpResponse<byte[]> response = http().getBytes(path, cookie);

        // then
        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).isEqualTo(PNG);
        assertThat(header(response, HttpHeaders.CONTENT_TYPE)).isEqualTo(MediaType.APPLICATION_OCTET_STREAM_VALUE);
    }

    @Test
    void aHostileFileNameDoesNotInjectHeaders() throws Exception {
        // given
        Person owner = person("download-name-" + UUID.randomUUID());
        StoredFile file = attach(owner, "scan.png", PNG);
        updateFile(file, file.contentType(), "evil\";\r\nX-Injected: yes.png");
        String cookie = cookie(owner);
        String path = path(file.id());

        // when
        HttpResponse<byte[]> response = http().getBytes(path, cookie);

        // then
        assertThat(response.statusCode()).isEqualTo(200);
        Optional<String> injected = response.headers().firstValue("X-Injected");
        assertThat(injected).isEmpty();
        assertThat(header(response, HttpHeaders.CONTENT_DISPOSITION)).doesNotContain("\r", "\n");
    }

    @Test
    void anotherOwnerAndAMissingFileGetTheSameNotFound() throws Exception {
        // given
        Person owner = person("download-file-owner-" + UUID.randomUUID());
        Person other = person("download-file-other-" + UUID.randomUUID());
        StoredFile file = attach(owner, "scan.png", PNG);
        String cookie = cookie(other);
        String path = path(file.id());
        UUID missingId = UUID.randomUUID();
        String missingPath = path(missingId);

        // when
        HttpResponse<byte[]> foreign = http().getBytes(path, cookie);
        HttpResponse<byte[]> missing = http().getBytes(missingPath, cookie);

        // then
        assertThat(foreign.statusCode()).isEqualTo(404);
        assertThat(missing.statusCode()).isEqualTo(404);
        assertThat(header(foreign, HttpHeaders.CONTENT_TYPE)).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(header(missing, HttpHeaders.CONTENT_TYPE)).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(text(foreign)).isEqualTo(text(missing));
        FileService files = bean(FileService.class);
        Optional<StoredFile> stored = files.find(owner.id(), file.id());
        assertThat(stored).isPresent();
    }

    @Test
    void aFileDeletedAfterTheMetadataReadIsNotFound() throws Exception {
        // given
        Person owner = person("download-deleted-content-" + UUID.randomUUID());
        StoredFile file = attach(owner, "scan.png", PNG);
        String cookie = cookie(owner);
        String path = path(file.id());
        FileService files = bean(FileService.class);
        Optional<StoredFile> metadata = files.find(owner.id(), file.id());
        assertThat(metadata).isPresent();
        bean(StorageProbe.class).delete(file.storageKey());

        // when
        HttpResponse<byte[]> response = http().getBytes(path, cookie);

        // then
        assertThat(response.statusCode()).isEqualTo(404);
        assertThat(header(response, HttpHeaders.CONTENT_TYPE)).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    }

    @Test
    void anUnauthenticatedCallerIsRejected() throws Exception {
        // given
        Person owner = person("download-anonymous-" + UUID.randomUUID());
        StoredFile file = attach(owner, "scan.png", PNG);
        String path = path(file.id());

        // when
        HttpResponse<byte[]> response = http().getBytes(path, null);

        // then
        assertThat(response.statusCode()).isEqualTo(401);
        assertThat(text(response)).contains("\"code\":\"unauthenticated\"");
    }

    private StoredFile attach(Person owner, String name, byte[] content) {
        FileUpload upload = new FileUpload(name, new ByteArrayInputStream(content));
        return bean(FileService.class).attach(owner.id(), upload, linked -> {});
    }

    private void updateFile(StoredFile file, String contentType, String originalName) {
        jdbc().sql("UPDATE stored_file SET content_type = ?, original_name = ? WHERE id = ?")
                .param(contentType)
                .param(originalName)
                .param(file.id())
                .update();
    }

    private String cookie(Person person) {
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        Session session = createSession(repository, person);
        return HttpSessionClient.sessionCookie(session.getId());
    }

    private <S extends Session> S createSession(SessionRepository<S> repository, Person person) {
        S session = repository.createSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(authenticationOf(person)));
        repository.save(session);
        return session;
    }

    private HttpSessionClient http() {
        return new HttpSessionClient(port);
    }

    private static String path(UUID fileId) {
        return FILE_PATH + fileId;
    }

    private static String header(HttpResponse<?> response, String name) {
        return response.headers().firstValue(name).orElseThrow();
    }

    private static String text(HttpResponse<byte[]> response) {
        return new String(response.body(), StandardCharsets.UTF_8);
    }
}
