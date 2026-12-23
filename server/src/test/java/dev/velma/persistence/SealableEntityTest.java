package dev.velma.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class SealableEntityTest {

    @Test
    void acceptsAReadableAndAProperlySealedRecord() {
        // given
        SealableEntity readable = record(false, null, true);
        SealableEntity sealed = record(true, "v1.AAAA", false);

        // when
        ThrowingCallable checkReadable = readable::requireSealed;
        ThrowingCallable checkSealed = sealed::requireSealed;

        // then
        assertThatCode(checkReadable).doesNotThrowAnyException();
        assertThatCode(checkSealed).doesNotThrowAnyException();
    }

    @Test
    void refusesEveryOtherCombination() {
        // given
        SealableEntity readableInEncrypted = record(true, null, true);
        SealableEntity bothForms = record(true, "v1.AAAA", true);
        SealableEntity sealedInReadable = record(false, "v1.AAAA", false);

        // when
        List<Throwable> refused = Stream.of(readableInEncrypted, bothForms, sealedInReadable)
                .map(entity -> catchThrowable(entity::requireSealed))
                .toList();

        // then
        assertThat(refused).allSatisfy(failure -> assertThat(failure).isInstanceOf(IllegalStateException.class));
    }

    private static SealableEntity record(boolean encrypted, @Nullable String cipherText, boolean readableText) {
        SealableEntity entity = new SealableEntity(UUID.randomUUID()) {
            @Override
            protected boolean holdsReadableText() {
                return readableText;
            }
        };

        entity.seal(encrypted, cipherText);

        return entity;
    }
}
