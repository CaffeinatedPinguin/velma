package dev.velma.web;

import java.util.List;
import org.springframework.data.domain.Page;

/** The page/size list answer shared by every list endpoint; never the Spring {@link Page} itself. */
public record PageResponse<T>(List<T> items, int page, int size, long totalElements, int totalPages) {

    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }
}
