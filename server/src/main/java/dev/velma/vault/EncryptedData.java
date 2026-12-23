package dev.velma.vault;

import dev.velma.identity.PersonId;

/** A module that stores data encrypted with the person's key and can remove all of it. */
public interface EncryptedData {

    /** Removes every encrypted record of the person inside the caller's transaction. */
    void deleteAll(PersonId person);
}
