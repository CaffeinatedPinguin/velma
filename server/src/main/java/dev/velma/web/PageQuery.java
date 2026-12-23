package dev.velma.web;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.util.Set;
import org.jspecify.annotations.Nullable;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** The page/size paging shared by every list endpoint; every value is an optional query parameter. */
@ParameterObject
public record PageQuery(
        @Schema(description = "The zero-based page number", example = "0", type = "integer", format = "int32")
        @Min(0)
        @Nullable
        Integer page,

        @Schema(
                description = "The page size, between 1 and " + MAX_SIZE,
                example = "50",
                type = "integer",
                format = "int32")
        @Min(1)
        @Max(MAX_SIZE)
        @Nullable
        Integer size,

        @Schema(description = "The sort key: field,asc or field,desc", example = "name,asc", type = "string") @Nullable
        String sort) {

    public static final int DEFAULT_PAGE = 0;

    public static final int DEFAULT_SIZE = 50;

    public static final int MAX_SIZE = 100;

    public int pageNumber() {
        return page == null ? DEFAULT_PAGE : page;
    }

    public int pageSize() {
        return size == null ? DEFAULT_SIZE : size;
    }

    /**
     * Builds the Spring page request, rejecting a sort field outside the endpoint's whitelist.
     */
    public Pageable toPageable(Set<String> sortableFields) {
        PageRequest request = PageRequest.of(pageNumber(), pageSize());
        if (sort == null || sort.isBlank()) {
            return request;
        }

        String[] segments = sort.split(",", -1);
        String field = segments[0];
        if (!sortableFields.contains(field)) {
            throw new ApiException(CommonError.INVALID_SORT);
        }

        Sort.Direction direction = directionOf(segments);
        return request.withSort(Sort.by(direction, field));
    }

    private static Sort.Direction directionOf(String[] segments) {
        boolean validShape = segments.length == 1 || segments.length == 2;
        if (!validShape) {
            throw new ApiException(CommonError.INVALID_SORT);
        }

        if (segments.length == 1) {
            return Sort.Direction.ASC;
        }

        return direction(segments[1]);
    }

    private static Sort.Direction direction(String value) {
        if ("asc".equals(value)) {
            return Sort.Direction.ASC;
        }

        if ("desc".equals(value)) {
            return Sort.Direction.DESC;
        }

        throw new ApiException(CommonError.INVALID_SORT);
    }
}
