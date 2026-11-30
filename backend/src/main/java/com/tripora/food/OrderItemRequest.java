package com.tripora.food;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record OrderItemRequest(
        @NotNull(message = "Menu item is required")
        UUID menuItemId,

        @Min(value = 1, message = "Quantity must be at least 1")
        @Max(value = 20, message = "Quantity must be at most 20")
        int quantity
) {
}
