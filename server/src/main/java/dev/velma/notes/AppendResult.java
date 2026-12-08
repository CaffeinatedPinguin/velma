package dev.velma.notes;

/**
 * The note after an append and the character index where the appended fragment starts. A repeated
 * request with the same key returns the original index and does not change the note again.
 */
public record AppendResult(Note note, int appendedContentStart) {}
