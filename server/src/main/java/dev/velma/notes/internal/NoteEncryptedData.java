package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.vault.EncryptedData;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** The note side of removing everything encrypted: the notes first, then their lists. */
@Component
@RequiredArgsConstructor
class NoteEncryptedData implements EncryptedData {

    private final NoteRepository notes;

    private final NoteListRepository lists;

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void deleteAll(PersonId person) {
        notes.deleteAllByPersonIdAndCipherTextIsNotNull(person.value());
        notes.flush();
        lists.deleteAllByPersonIdAndEncryptedTrue(person.value());
        lists.flush();
    }
}
