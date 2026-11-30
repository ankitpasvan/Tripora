package com.tripora.payment;

import java.math.BigDecimal;

/**
 * Provider abstraction for payments. Implementations must never move real
 * money: Razorpay runs in TEST mode only, and the mock provider simulates
 * success deterministically for demo bookings.
 */
public interface PaymentProvider {

    /** Human-readable provider name, e.g. "RAZORPAY_TEST" or "MOCK". */
    String name();

    /** True when this provider is usable with the current configuration. */
    boolean available();

    /**
     * Creates an order with the provider and returns the provider order id.
     *
     * @param amount      amount in INR (major units, e.g. 1250.50)
     * @param bookingRef  Tripora booking reference, used as the receipt
     */
    String createOrder(BigDecimal amount, String bookingRef);

    /**
     * Verifies a provider-side signature.
     *
     * @param orderId    provider order id
     * @param paymentId  provider payment id
     * @param signature  signature supplied by the client / webhook
     */
    boolean verifySignature(String orderId, String paymentId, String signature);
}
