package com.tripora.payment.dto;

import com.tripora.payment.BookingType;
import com.tripora.payment.Payment;
import com.tripora.payment.PaymentMethod;
import com.tripora.payment.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Payment as returned by the API. {@code demo} is always true: no real money moves. */
public record PaymentResponse(
        Long id,
        String bookingRef,
        BookingType bookingType,
        BigDecimal amount,
        String currency,
        PaymentMethod method,
        PaymentStatus status,
        String provider,
        String providerOrderId,
        String providerRef,
        boolean webhookVerified,
        boolean demo,
        String mode,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(
                p.getId(), p.getBookingRef(), p.getBookingType(), p.getAmount(), p.getCurrency(),
                p.getMethod(), p.getStatus(), p.getProvider(), p.getProviderOrderId(),
                p.getProviderRef(), p.isWebhookVerified(), true, "TEST",
                p.getCreatedAt(), p.getUpdatedAt());
    }
}
