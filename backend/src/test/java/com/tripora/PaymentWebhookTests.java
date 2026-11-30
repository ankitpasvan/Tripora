package com.tripora;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * PaymentWebhookTests — Worker 12 (QA).
 * Landed contract (PaymentController/PaymentService/RazorpayTestProvider, verified 2026-12-01):
 * - POST /api/payments/webhook, Razorpay-style JSON body, header
 *   {@code X-Razorpay-Signature} = HMAC-SHA256(raw body, secret from
 *   {@code razorpay.webhook.secret} / {@code app.payment.webhook-secret}).
 * - Bad/missing signature -> 400 (IllegalArgumentException -> ApiResponse.error).
 * - Valid signature on {@code payment.captured} -> 200 with
 *   {@code data {verified:true, event, orderId, paymentUpdated}} even for an
 *   unknown order (verify-only no-op); replay -> 200 again (idempotent).
 *
 * KNOWN BLOCKER: SecurityConfig does NOT permit POST /api/payments/webhook —
 * the controller's own javadoc says it must be public (Razorpay calls it
 * without a JWT), but the filter chain requires authentication for it, so
 * unauthenticated webhook calls currently get 403 before reaching the
 * controller. These tests are EXPECTED TO FAIL with 403 until SecurityConfig
 * adds {@code .requestMatchers(HttpMethod.POST, "/api/payments/webhook").permitAll()}.
 */
class PaymentWebhookTests extends BaseIntegrationTest {

    @Value("${razorpay.webhook.secret:test-webhook-secret}")
    private String webhookSecret;

    private static final String BODY = """
            {"event":"payment.captured","payload":{"payment":{"entity":{"""
            + "\"id\":\"pay_test123\",\"order_id\":\"order_test123\",\"status\":\"captured\","
            + "\"amount\":150000,\"currency\":\"INR\"}}}}";

    private String hmacSha256Hex(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] digest = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder(digest.length * 2);
        for (byte b : digest) {
            hex.append(String.format("%02x", b));
        }
        return hex.toString();
    }

    private JsonNode postWebhook(String signature) throws Exception {
        var req = post("/api/payments/webhook")
                .contentType(MediaType.APPLICATION_JSON)
                .content(BODY);
        if (signature != null) {
            req.header("X-Razorpay-Signature", signature);
        }
        return parse(mockMvc.perform(req).andReturn());
    }

    @Test
    void badSignatureReturns400() throws Exception {
        JsonNode json = postWebhook("deadbeef-invalid-signature");
        assertEquals(400, lastStatus,
                "Webhook with bad signature must return 400 (currently 403 — webhook is not "
                        + "permitAll in SecurityConfig; see class javadoc): " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void missingSignatureReturns400() throws Exception {
        JsonNode json = postWebhook(null);
        assertEquals(400, lastStatus,
                "Webhook without signature must return 400 (currently 403 — see class javadoc): " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void goodSignatureReturns200Verified() throws Exception {
        String signature = hmacSha256Hex(BODY, webhookSecret);
        JsonNode json = postWebhook(signature);
        assertEquals(200, lastStatus,
                "Webhook with valid signature must return 200 (currently 403 — see class javadoc): " + json);
        assertSuccessEnvelope(json);
        assertTrue(json.path("data").path("verified").asBoolean(false),
                "Valid webhook response must have data.verified=true: " + json);
        assertEquals("payment.captured", json.path("data").path("event").asText(),
                "Webhook response must echo the event: " + json);
        assertEquals("order_test123", json.path("data").path("orderId").asText(),
                "Webhook response must echo the order id: " + json);
    }

    @Test
    void goodSignatureIsIdempotentOnReplay() throws Exception {
        String signature = hmacSha256Hex(BODY, webhookSecret);
        JsonNode first = postWebhook(signature);
        assertEquals(200, lastStatus, "First valid webhook must return 200: " + first);
        JsonNode second = postWebhook(signature);
        assertEquals(200, lastStatus, "Replaying a valid webhook must still return 200: " + second);
        assertTrue(second.path("data").path("verified").asBoolean(false),
                "Replayed webhook must still verify: " + second);
    }
}
