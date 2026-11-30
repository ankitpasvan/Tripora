package com.tripora.payment.dto;

import com.tripora.payment.BookingType;
import com.tripora.payment.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record CreatePaymentRequest(
        @NotBlank String bookingRef,
        @NotNull BookingType bookingType,
        @NotNull @DecimalMin(value = "1.00", message = "amount must be at least 1.00") BigDecimal amount,
        @NotNull PaymentMethod method,
        @NotBlank @Size(max = 128) String idempotencyKey,
        String userEmail
) {
}
