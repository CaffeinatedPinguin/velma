package dev.velma.web;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Marks an operation that the user security chain permits without a session (ADR 0005). The public
 * contract and the owner-isolation guard read this single annotation, so a new public endpoint is
 * marked in one place instead of a hand-kept operation list.
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface PublicEndpoint {}
