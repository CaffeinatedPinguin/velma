package dev.velma.tasks;

import jakarta.persistence.Version;

/** A test fixture: a tasks type with @Version that is not an entity, so the entity rule ignores it. */
public class VersionedTaskEntity {

    @Version
    private long version;
}
