package testfixtures.tasks;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Version;
import java.util.UUID;

/** A test fixture outside the scanned modules: a tasks entity with @Version, which the rule rejects (ADR 0002 D22). */
@Entity
public class VersionedTaskEntityFixture {

    @Id
    private UUID id;

    @Version
    private long version;
}
