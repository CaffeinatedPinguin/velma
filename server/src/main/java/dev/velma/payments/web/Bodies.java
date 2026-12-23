package dev.velma.payments.web;

import java.util.List;
import java.util.function.Function;
import org.jspecify.annotations.Nullable;

/** Small mappings the response records share, so a mapper names each converted part before it builds the body. */
final class Bodies {

    private Bodies() {}

    /** The converted items of a list, in order. */
    static <T, R> List<R> list(List<T> items, Function<T, R> mapper) {
        return items.stream().map(mapper).toList();
    }

    /** The converted value, or null when there is none. */
    static <T, R> @Nullable R nullable(@Nullable T value, Function<T, R> mapper) {
        return value == null ? null : mapper.apply(value);
    }
}
