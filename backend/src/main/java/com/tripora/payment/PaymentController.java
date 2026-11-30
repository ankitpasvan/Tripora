package com.tripora.payment;

import com.tripora.common.ApiResponse;
import com.tripora.payment.dto.CreatePaymentRequest;
import com.tripora.payment.dto.PaymentResponse;
import com.tripora.payment.dto.VerifyPaymentRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Payment endpoints. All payments are DEMO (Razorpay TEST mode or mock);
 * every response carries demo=true / mode=TEST.
 *
 * NOTE FOR SECURITY CONFIG: {@code POST /api/payments/webhook} must be
 * publicly accessible (Razorpay calls it without a JWT) — permit it in
 * SecurityConfig while keeping every other payment endpoint authenticated.
 */
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PaymentResponse>> create(
            @Valid @RequestBody CreatePaymentRequest request, Authentication authentication) {
        String email = authentication != null ? authentication.getName() : null;
        Payment payment = paymentService.createPayment(request, email);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(PaymentResponse.from(payment),
                        "Demo payment created (TEST mode — no real money charged)"));
    }

    @PostMapping("/{id}/verify")
    public ResponseEntity<ApiResponse<PaymentResponse>> verify(
            @PathVariable Long id, @Valid @RequestBody VerifyPaymentRequest request) {
        Payment payment = paymentService.verifyPayment(id, request);
        return ResponseEntity.ok(ApiResponse.ok(PaymentResponse.from(payment),
                "Demo payment verified successfully"));
    }

    @PostMapping("/{id}/fail")
    public ResponseEntity<ApiResponse<PaymentResponse>> markFailed(@PathVariable Long id) {
        Payment payment = paymentService.markFailed(id);
        return ResponseEntity.ok(ApiResponse.ok(PaymentResponse.from(payment), "Payment marked as failed"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PaymentResponse>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(PaymentResponse.from(paymentService.getById(id))));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> listByBooking(
            @RequestParam String bookingRef) {
        List<PaymentResponse> result = paymentService.listByBooking(bookingRef).stream()
                .map(PaymentResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> listMine(Authentication authentication) {
        String email = authentication != null ? authentication.getName() : "";
        List<PaymentResponse> result = paymentService.listMine(email).stream()
                .map(PaymentResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    /**
     * Razorpay webhook. A bad or missing HMAC-SHA256 signature is rejected
     * with 400 and changes nothing. A valid signature always returns 200
     * with {@code data.verified=true}, even for an unknown order (verify-only
     * no-op) or a replayed event, so webhooks stay idempotent.
     */
    @PostMapping("/webhook")
    public ResponseEntity<ApiResponse<Map<String, Object>>> webhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        try {
            PaymentService.WebhookOutcome outcome = paymentService.handleWebhook(rawBody, signature);
            Map<String, Object> data = new java.util.LinkedHashMap<>();
            data.put("verified", outcome.verified());
            data.put("event", outcome.event());
            data.put("orderId", outcome.orderId());
            data.put("paymentUpdated", outcome.paymentUpdated());
            return ResponseEntity.ok(ApiResponse.ok(data, "Webhook verified"));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error(e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(ApiResponse.error(e.getMessage()));
        }
    }
}
