package dev.velma.identity.internal;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface LocalAccountRepository extends JpaRepository<LocalAccountEntity, UUID> {

    @Modifying
    @Query(value = "LOCK TABLE local_account IN SHARE ROW EXCLUSIVE MODE", nativeQuery = true)
    void lockForBootstrap();

    Optional<LocalAccountEntity> findByUsername(String username);

    List<LocalAccountEntity> findAllByOrderByUsernameAsc();

    @Query("select case when count(account) > 0 then true else false end from LocalAccountEntity account")
    boolean existsAny();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select account from LocalAccountEntity account where account.id = :id")
    Optional<LocalAccountEntity> findByIdForUpdate(@Param("id") UUID id);

    @Modifying
    @Query("""
            update LocalAccountEntity account
            set account.passwordHash = :#{#password.passwordHash},
                account.mustChangePassword = :#{#password.mustChangePassword},
                account.version = account.version + 1,
                account.updatedAt = :#{#password.updatedAt}
            where account.id = :id and account.version = :expectedVersion
            """)
    int updatePasswordIfVersionMatches(
            @Param("id") UUID id,
            @Param("expectedVersion") long expectedVersion,
            @Param("password") PasswordValues password);
}
