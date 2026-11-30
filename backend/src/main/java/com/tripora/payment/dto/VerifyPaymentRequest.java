package com.tripora.payment.dto;

import jakarta.validation.constraints.NotBlank;

public record VerifyPaymentRequest(
        @NotBlank String providerPaymentId,
        String signature
) {
}
