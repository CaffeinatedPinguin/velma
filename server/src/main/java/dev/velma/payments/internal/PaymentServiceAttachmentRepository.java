package dev.velma.payments.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface PaymentServiceAttachmentRepository extends JpaRepository<PaymentServiceAttachmentEntity, UUID> {

    Optional<PaymentServiceAttachmentEntity> findByServiceIdAndFileIdAndPersonId(
            UUID serviceId, UUID fileId, UUID personId);

    @Query("select a.fileId from PaymentServiceAttachmentEntity a"
            + " where a.serviceId = :serviceId and a.personId = :personId order by a.createdAt asc, a.id asc")
    List<UUID> findFileIds(@Param("serviceId") UUID serviceId, @Param("personId") UUID personId);
}
