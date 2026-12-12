package com.truckconnect.kyc;

import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KycRepository extends JpaRepository<KycDocument, Long> {
    @EntityGraph(attributePaths = "user")
    List<KycDocument> findByStatusNotOrderBySubmittedOnDesc(KycStatus status);
}
