package com.truckconnect.kyc;

import com.truckconnect.kyc.KycService.KycDto;
import com.truckconnect.kyc.KycService.ReviewRequest;
import com.truckconnect.security.AuthUser;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/kyc")
@RequiredArgsConstructor
public class KycController {
    private final KycService kyc;

    @GetMapping
    public List<KycDto> queue() { return kyc.queue(); }

    @PatchMapping("/{id}")
    public KycDto review(@PathVariable Long id, @RequestBody ReviewRequest req, @AuthenticationPrincipal AuthUser admin) {
        return kyc.review(id, req, admin);
    }
}
