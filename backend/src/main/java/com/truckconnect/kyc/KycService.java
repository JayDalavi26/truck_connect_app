package com.truckconnect.kyc;

import com.truckconnect.common.ApiException;
import com.truckconnect.security.AuthUser;
import com.truckconnect.user.Role;
import com.truckconnect.user.User;
import com.truckconnect.user.UserRepository;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class KycService {
    public static final List<String> DRIVER_DOCUMENTS = List.of(
        "PAN", "Aadhaar verification", "Driving License", "Vehicle Registration Certificate", "Insurance", "Fitness Certificate");
    private static final List<KycStatus> REVIEW_OUTCOMES =
        List.of(KycStatus.VERIFIED, KycStatus.REJECTED, KycStatus.RESUBMISSION_REQUIRED);

    public record KycDto(String id, String applicant, String role, String docType, String submitted, String status) {}
    public record ReviewRequest(String status, String remarks) {}

    private final KycRepository repo;
    private final UserRepository users;

    public void createEmptyChecklist(User driver) {
        DRIVER_DOCUMENTS.forEach(type -> {
            KycDocument d = new KycDocument();
            d.setUser(driver);
            d.setDocType(type);
            d.setStatus(KycStatus.NOT_SUBMITTED);
            repo.save(d);
        });
    }

    @Transactional(readOnly = true)
    public List<KycDto> queue() {
        return repo.findByStatusNotOrderBySubmittedOnDesc(KycStatus.NOT_SUBMITTED).stream().map(this::toDto).toList();
    }

    @Transactional
    public KycDto review(Long id, ReviewRequest req, AuthUser admin) {
        KycStatus outcome = KycStatus.fromLabel(req.status());
        if (!REVIEW_OUTCOMES.contains(outcome)) throw ApiException.badRequest("A review must approve, reject or request resubmission.");
        KycDocument doc = repo.findById(id).orElseThrow(() -> ApiException.notFound("Document not found."));
        doc.setStatus(outcome);
        doc.setReviewedBy(users.getReferenceById(admin.id()));
        doc.setReviewedAt(Instant.now());
        doc.setRemarks(req.remarks());
        return toDto(doc);
    }

    private KycDto toDto(KycDocument d) {
        String role = d.getUser().getRole() == Role.OWNER ? "Truck Owner" : "Driver";
        return new KycDto("K-" + d.getId(), d.getUser().getFullName(), role, d.getDocType(),
            d.getSubmittedOn() == null ? null : d.getSubmittedOn().toString(), d.getStatus().label());
    }
}
