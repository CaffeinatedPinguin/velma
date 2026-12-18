package dev.velma.web;

/**
 * Builds the one pattern form every substring search binds into a JPQL {@code LIKE} with
 * {@code ESCAPE '\'}: the backslash, percent and underscore of the text become literal characters.
 */
public final class LikePattern {

    private LikePattern() {}

    /** The {@code %text%} pattern with the LIKE wildcards of the text escaped. */
    public static String contains(String text) {
        String escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return "%" + escaped + "%";
    }
}
