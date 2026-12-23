package dev.velma.files.web;

import dev.velma.files.FileService;
import dev.velma.files.FileTypes;
import dev.velma.files.StoredFile;
import dev.velma.identity.PersonId;
import dev.velma.web.ApiException;
import dev.velma.web.ApiPaths;
import dev.velma.web.CommonError;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.NoSuchFileException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter for downloading stored attachments (ADR 0011). */
@Tag(name = "files")
@Slf4j
@RestController
@RequiredArgsConstructor
final class FilesController {

    private static final String FILE_PATH = ApiPaths.PREFIX + "/files/{fileId}";

    private static final String ERROR_MEDIA_TYPE = MediaType.APPLICATION_PROBLEM_JSON_VALUE;

    private final FileService files;

    @DownloadFileOperation
    @ApiResponses({
        @ApiResponse(
                responseCode = "200",
                description = "The stored file.",
                content = {
                    @Content(mediaType = FileTypes.PDF, schema = @Schema(type = "string", format = "binary")),
                    @Content(mediaType = FileTypes.JPEG, schema = @Schema(type = "string", format = "binary")),
                    @Content(mediaType = FileTypes.PNG, schema = @Schema(type = "string", format = "binary")),
                    @Content(mediaType = FileTypes.WEBP, schema = @Schema(type = "string", format = "binary")),
                    @Content(mediaType = FileTypes.PLAIN_TEXT, schema = @Schema(type = "string", format = "binary")),
                    @Content(
                            mediaType = MediaType.APPLICATION_OCTET_STREAM_VALUE,
                            schema = @Schema(type = "string", format = "binary"))
                }),
        @ApiResponse(
                responseCode = "404",
                description = "The file was not found.",
                content =
                        @Content(mediaType = ERROR_MEDIA_TYPE, schema = @Schema(implementation = ProblemDetail.class)))
    })
    @GetMapping(path = FILE_PATH)
    ResponseEntity<Resource> downloadFile(@PathVariable UUID fileId, CurrentUser user) {
        PersonId owner = new PersonId(user.personId());
        StoredFile file = files.find(owner, fileId).orElseThrow(() -> {
            log.debug("Rejected a download: file {} of person {} does not exist.", fileId, owner.value());
            return notFound();
        });

        return DownloadResponse.of(file, open(file));
    }

    private InputStream open(StoredFile file) {
        try {
            return files.open(file);
        } catch (UncheckedIOException exception) {
            if (exception.getCause() instanceof NoSuchFileException) {
                log.warn("The content of stored file {} is missing from the storage.", file.id());
                throw notFound();
            }

            throw exception;
        }
    }

    private static ApiException notFound() {
        return new ApiException(CommonError.NOT_FOUND);
    }
}
