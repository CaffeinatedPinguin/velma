package dev.velma.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/**
 * The shape every record shares that the browser may encrypt: the kind it takes from its container
 * and the cipher text. The check runs before every insert and update, so a write path that forgets
 * the rule fails instead of storing readable text. The database repeats it as constraints, which
 * also cover bulk queries (ADR 0014).
 */
@Getter
@MappedSuperclass
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public abstract class SealableEntity extends BaseEntity {

    public static final int CIPHER_MAX_LENGTH = 90_000;

    @Column(name = "encrypted", nullable = false)
    private boolean encrypted;

    @Column(name = "cipher_text", length = CIPHER_MAX_LENGTH)
    private @Nullable String cipherText;

    protected SealableEntity(UUID id) {
        super(id);
    }

    /** Sets the kind and the cipher text together; the readable fields are the subclass's part. */
    protected final void seal(boolean containerEncrypted, @Nullable String sealedText) {
        this.encrypted = containerEncrypted;
        this.cipherText = sealedText;
    }

    /** Whether any field that must travel inside the cipher text holds readable text. */
    protected abstract boolean holdsReadableText();

    @PrePersist
    @PreUpdate
    void requireSealed() {
        boolean sealedProperly = encrypted ? cipherText != null && !holdsReadableText() : cipherText == null;
        if (!sealedProperly) {
            throw new IllegalStateException("Refused to store a " + (encrypted ? "readable" : "sealed")
                    + " record in the wrong container: " + getId());
        }
    }
}
