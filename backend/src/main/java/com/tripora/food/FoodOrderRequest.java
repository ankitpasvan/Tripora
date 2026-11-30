package com.tripora.food;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import java.util.UUID;

public record FoodOrderRequest(
        @NotBlank(message = "PNR is required")
        @Pattern(regexp = "\\d{10}", message = "PNR must be a 10-digit number")
        String pnr,

        @NotBlank(message = "Delivery station is required")
        String deliveryStation,

        @NotNull(message = "Restaurant is required")
        UUID restaurantId,

        @NotEmpty(message = "At least one item is required")
        @Valid
        List<OrderItemRequest> items,

        /** Optional payment reference (Razorpay test mode / mock). */
        String paymentRef
) {
}
