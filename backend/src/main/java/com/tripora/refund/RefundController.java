package com.tripora.refund;

import com.tripora.common.ApiResponse;
import com.tripora.refund.dto.CreateRefundRequest;
import com.tripora.refund.dto.RefundResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** User-facing refund endpoints. Admin transitions live in AdminController. */
@RestController
@RequestMapping("/api/refunds")
public class RefundController {

    private final RefundService refundService;

    public RefundController(RefundService refundService) {
        this.refundService = refundService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RefundResponse>> requestRefund(
            @Valid @RequestBody CreateRefundRequest request, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(refundService.requestRefund(request, authentication.getName()),
                        "Refund requested (demo)"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<RefundResponse>> getById(
            @PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.ok(refundService.getById(id, authentication.getName())));
    }

    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<RefundResponse>>> listMine(Authentication authentication) {
        return ResponseEntity.ok(ApiResponse.ok(refundService.listMine(authentication.getName())));
    }
}
