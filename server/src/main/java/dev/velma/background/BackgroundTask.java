package dev.velma.background;

import java.time.Duration;

/**
 * A unit of periodic work owned by the background runner (ADR 0010). A module exposes one bean per
 * task; the runner alone decides when the task runs.
 */
public interface BackgroundTask {

    /** The unique name of the task; a duplicate name fails the runner at startup. */
    String name();

    /** How long the runner waits after a run before it starts the next one. */
    Duration period();

    /** Runs one attempt; a thrown exception is logged and does not stop the next run. */
    void run();
}
