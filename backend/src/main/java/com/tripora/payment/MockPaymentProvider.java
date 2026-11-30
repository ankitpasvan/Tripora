package com.tripora.payment;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * Deterministic demo provider. No network calls, no real money.
 * Every order succeeds; signatures are accepted only when they match the
 * demo scheme {@code demo-sig:<orderId>:<paymentId>} so the verify flow is
 * still exercised end to end.
 */
@Component
public class MockPaymentProvider implements PaymentProvider {

    @Override
    public String name() {
        return "MOCK";
    }

    @Override
    public boolean available() {
        return true;
    }

    @Override
    public String createOrder(BigDecimal amount, String bookingRef) {
        return "order_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    }

    @Override
    public boolean verifySignature(String orderId, String paymentId, String signature) {
        if (orderId == null || paymentId == null || signature == null) {
            return false;
        }
        String expected = "demo-sig:" + orderId + ":" + paymentId;
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                signature.getBytes(StandardCharsets.UTF_8));
    }

    /** Demo payment id issued for a successful mock payment. */
    public String demoPaymentId() {
        return "pay_demo_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    }
}
