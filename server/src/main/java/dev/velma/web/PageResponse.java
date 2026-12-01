package dev.velma.web;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/** The page/size list answer shared by every list endpoint; never the Spring {@link Page} itself. */
public record PageResponse<T>(List<T> items, int page, int size, long totalElements, int totalPages) {

    public static <E, T> PageResponse<T> from(Page<E> page, Function<E, T> mapper) {
        List<T> items = page.getContent().stream().map(mapper).toList();
        return new PageResponse<>(
                items, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }
}
