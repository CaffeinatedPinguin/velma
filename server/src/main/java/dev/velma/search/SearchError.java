package dev.velma.search;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the search module; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum SearchError implements ErrorCode {
    SEARCH_QUERY_INVALID(HttpStatus.BAD_REQUEST, "The search query is invalid.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the search module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
