package dev.velma.testsupport;

import dev.velma.files.FileStorage;
import dev.velma.files.internal.LocalDiskFileStorage;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** A local-storage delegate that records whether a write ran inside a transaction. */
public final class StorageProbe implements FileStorage {

    private final LocalDiskFileStorage delegate;

    private final AtomicBoolean transactionActive = new AtomicBoolean();

    private final AtomicBoolean failDelete = new AtomicBoolean();

    private final List<UUID> storedKeys = new ArrayList<>();

    StorageProbe(LocalDiskFileStorage delegate) {
        this.delegate = delegate;
    }

    @Override
    public void store(UUID key, InputStream content) {
        storedKeys.add(key);
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            transactionActive.set(true);
        }

        delegate.store(key, content);
    }

    @Override
    public InputStream open(UUID key) {
        return delegate.open(key);
    }

    @Override
    public void delete(UUID key) {
        if (failDelete.get()) {
            throw new UncheckedIOException(new IOException("delete failed"));
        }

        delegate.delete(key);
    }

    public boolean sawActiveTransaction() {
        return transactionActive.get();
    }

    public void failDelete(boolean value) {
        failDelete.set(value);
    }

    /** The keys passed to {@link #store} since the last reset, so a test can inspect one write. */
    public List<UUID> storedKeys() {
        return List.copyOf(storedKeys);
    }

    public void reset() {
        transactionActive.set(false);
        failDelete.set(false);
        storedKeys.clear();
    }
}
