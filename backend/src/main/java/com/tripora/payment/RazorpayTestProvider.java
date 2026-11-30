package com.tripora.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Razorpay TEST-mode provider, implemented with plain HTTP so no Razorpay SDK
 * dependency is required. Uses only the test API at api.razorpay.com.
 *
 * <p>Credentials come from the environment ({@code RAZORPAY_KEY_ID} and
 * {@code RAZORPAY_KEY_SECRET}); they are never stored in code or in the repo.
 * With no keys configured the provider reports unavailable and the payment
 * service falls back to {@link MockPaymentProvider}. Live (non-test) keys
 * are refused: Tripora must complete business KYC before any live payment,
 * and this provider never enables it.</p>
 */
@Component
public class RazorpayTestProvider implements PaymentProvider {

    private static final Logger log = LoggerFactory.getLogger(RazorpayTestProvider.class);
    private static final String ORDERS_URL = "https://api.razorpay.com/v1/orders";

    private final String keyId;
    private final String keySecret;
    /** Razorpay dashboard webhook secret (NOT the API key secret). */
    private final String webhookSecret;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public RazorpayTestProvider(
            @Value("${RAZORPAY_KEY_ID:}") String keyId,
            @Value("${RAZORPAY_KEY_SECRET:}") String keySecret,
            @Value("${razorpay.webhook.secret:${app.payment.webhook-secret:}}") String webhookSecret) {
        this.keyId = keyId == null ? "" : keyId.trim();
        this.keySecret = keySecret == null ? "" : keySecret.trim();
        // Fall back to the API key secret only when no dedicated webhook
        // secret is configured, so demo/test webhooks keep working.
        this.webhookSecret = (webhookSecret == null || webhookSecret.isBlank())
                ? this.keySecret : webhookSecret.trim();
        this.httpClient = HttpClient.newHttpClient();
        this.objectMapper = new ObjectMapper();
    }

    @Override
    public String name() {
        return "RAZORPAY_TEST";
    }

    @Override
    public boolean available() {
        // Test keys issued by Razorpay start with "rzp_test_". Anything else
        // (empty, or a live key) is refused so real money can never move.
        return keyId.startsWith("rzp_test_") && !keySecret.isEmpty();
    }

    @Override
    public String createOrder(BigDecimal amount, String bookingRef) {
        try {
            long paise = amount.multiply(BigDecimal.valueOf(100)).longValueExact();
            String body = objectMapper.writeValueAsString(new OrderRequest(paise, "INR", bookingRef));
            String basicAuth = Base64.getEncoder()
                    .encodeToString((keyId + ":" + keySecret).getBytes(StandardCharsets.UTF_8));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(ORDERS_URL))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Basic " + basicAuth)
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("Razorpay test order failed: HTTP {} body={}", response.statusCode(), response.body());
                throw new IllegalStateException("Razorpay test order failed: HTTP " + response.statusCode());
            }
            JsonNode json = objectMapper.readTree(response.body());
            String orderId = json.path("id").asText(null);
            if (orderId == null || orderId.isBlank()) {
                throw new IllegalStateException("Razorpay test order response had no order id");
            }
            return orderId;
        } catch (IllegalStateException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalStateException("Could not reach Razorpay test API", e);
        }
    }

    @Override
    public boolean verifySignature(String orderId, String paymentId, String signature) {
        if (orderId == null || paymentId == null || signature == null || keySecret.isEmpty()) {
            return false;
        }
        try {
            String payload = orderId + "|" + paymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = bytesToHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    signature.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            log.warn("Razorpay signature verification error", e);
            return false;
        }
    }

    /** HMAC-SHA256 of the raw webhook body, using the webhook secret. */
    public boolean verifyWebhookSignature(String rawBody, String signature) {
        if (rawBody == null || signature == null || webhookSecret.isEmpty()) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = bytesToHex(mac.doFinal(rawBody.getBytes(StandardCharsets.UTF_8)));
            return MessageDigest.isEqual(
                    expected.getBytes(StandardCharsets.UTF_8),
                    signature.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            log.warn("Razorpay webhook signature verification error", e);
            return false;
        }
    }

    private static String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private record OrderRequest(long amount, String currency, String receipt) {
    }
}
