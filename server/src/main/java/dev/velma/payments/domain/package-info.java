/**
 * The pure payments model: schedule arithmetic, materialization, settlement and summary rules and
 * the reminder keys. It has no Spring, no JPA and no clock access; "today" and every zone-derived
 * date are parameters (ADR 0002, ADR 0006).
 */
@NullMarked
package dev.velma.payments.domain;

import org.jspecify.annotations.NullMarked;
