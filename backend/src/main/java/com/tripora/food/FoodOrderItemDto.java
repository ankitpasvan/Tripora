package com.tripora.food;

import java.math.BigDecimal;
import java.util.UUID;

/** One line item inside a placed food order. Prices are server-computed. */
public record FoodOrderItemDto(
        UUID menuItemId,
        String name,
        BigDecimal price,
        int quantity,
        boolean veg
) {
}
