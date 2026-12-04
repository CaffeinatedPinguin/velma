package dev.velma.tags.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import dev.velma.tags.TagColor;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagNames;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/** One tag row; the person id is a scalar without a foreign key. */
@Getter
@Entity
@Table(name = "tag")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TagEntity extends BaseEntity {

    private static final int COLOR_COLUMN_LENGTH = 20;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "name", nullable = false, length = TagNames.NAME_MAX_LENGTH)
    private String name;

    @Column(name = "normalized_name", nullable = false, length = TagNames.NORMALIZED_NAME_MAX_LENGTH)
    private String normalizedName;

    @Enumerated(EnumType.STRING)
    @Column(name = "color", length = COLOR_COLUMN_LENGTH)
    private @Nullable TagColor color;

    TagEntity(PersonId owner, TagDraft draft) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.name = draft.name();
        this.normalizedName = TagNames.normalized(draft.name());
        this.color = draft.color();
    }

    /** Stores the name in its normalized form together with the case-insensitive key. */
    void apply(TagDraft draft) {
        this.name = draft.name();
        this.normalizedName = TagNames.normalized(draft.name());
        this.color = draft.color();
    }
}
