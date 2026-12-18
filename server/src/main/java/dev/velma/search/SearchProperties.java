package dev.velma.search;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Operator settings of the search: the maximum number of items in each result section. */
@ConfigurationProperties(prefix = "velma.search")
public record SearchProperties(int limit) {

    public SearchProperties {
        if (limit < 1) {
            throw new IllegalArgumentException("velma.search.limit must be at least one.");
        }
    }
}
