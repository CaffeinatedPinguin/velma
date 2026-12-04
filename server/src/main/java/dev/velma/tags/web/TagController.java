package dev.velma.tags.web;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of one tag of the authenticated person; every operation uses that person. */
@Tag(name = "tags")
@RestController
@RequiredArgsConstructor
final class TagController {

    private final TagService tags;

    @GetTagOperation
    @GetMapping(path = TagWebPaths.TAG, produces = TagWebPaths.JSON)
    TagResponse getTag(@PathVariable UUID id, CurrentUser user) {
        var tag = tags.get(personIdOf(user), id);
        return TagResponse.from(tag);
    }

    @UpdateTagOperation
    @PutMapping(path = TagWebPaths.TAG, consumes = TagWebPaths.JSON, produces = TagWebPaths.JSON)
    TagResponse updateTag(@PathVariable UUID id, @RequestBody TagRequest request, CurrentUser user) {
        var tag = tags.update(personIdOf(user), id, request.toDraft());
        return TagResponse.from(tag);
    }

    @DeleteTagOperation
    @DeleteMapping(path = TagWebPaths.TAG)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteTag(@PathVariable UUID id, CurrentUser user) {
        tags.delete(personIdOf(user), id);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
