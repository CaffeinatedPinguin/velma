package dev.velma.tags.web;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the tag collection; every operation uses the authenticated person. */
@Tag(name = "tags")
@RestController
@RequiredArgsConstructor
final class TagsController {

    private final TagService tags;

    @GetTagsOperation
    @GetMapping(path = TagWebPaths.TAGS, produces = TagWebPaths.JSON)
    PageResponse<TagResponse> listTags(@Valid PageQuery query, CurrentUser user) {
        var page = tags.list(personIdOf(user), query);
        var items = page.items().stream().map(TagResponse::from).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreateTagOperation
    @PostMapping(path = TagWebPaths.TAGS, consumes = TagWebPaths.JSON, produces = TagWebPaths.JSON)
    ResponseEntity<TagResponse> createTag(@RequestBody TagRequest request, CurrentUser user) {
        var tag = tags.create(personIdOf(user), request.toDraft());
        UUID id = tag.id();
        var location = TagWebPaths.locationOf(id);

        return ResponseEntity.created(location).body(TagResponse.from(tag));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
