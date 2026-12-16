package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The body of ordering the tasks shown for one day. */
record TaskDayOrderRequest(
        @ArraySchema(
                arraySchema =
                        @Schema(
                                description = "The task ids in their new order",
                                requiredMode = Schema.RequiredMode.REQUIRED))
        @Nullable
        List<UUID> taskIds) {

    /** A missing list orders nothing. */
    List<UUID> ids() {
        return taskIds == null ? List.of() : List.copyOf(taskIds);
    }
}
