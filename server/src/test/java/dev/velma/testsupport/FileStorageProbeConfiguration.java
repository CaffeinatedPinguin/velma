package dev.velma.testsupport;

import dev.velma.files.FileProperties;
import dev.velma.files.internal.LocalDiskFileStorage;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

/** Replaces the file storage everywhere so a test can inspect the transaction state of a write. */
@TestConfiguration(proxyBeanMethods = false)
class FileStorageProbeConfiguration {

    @Bean
    @Primary
    StorageProbe storageProbe(LocalDiskFileStorage delegate) {
        return new StorageProbe(delegate);
    }

    @Bean
    StorageRootCleanup storageRootCleanup(FileProperties properties) {
        return new StorageRootCleanup(properties.root());
    }
}
