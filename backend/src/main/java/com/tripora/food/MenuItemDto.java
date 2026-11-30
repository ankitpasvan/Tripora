package com.tripora.food;

import java.math.BigDecimal;
import java.util.UUID;

/** Public read model for a menu item. */
public record MenuItemDto(
        UUID id,
        UUID restaurantId,
        String name,
        String description,
        BigDecimal price,
        boolean veg,
        String category,
        boolean available
) {
    public static MenuItemDto from(MenuItem m) {
        return new MenuItemDto(
                m.getId(), m.getRestaurant().getId(), m.getName(), m.getDescription(),
                m.getPrice(), m.isVeg(), m.getCategory(), m.isAvailable());
    }
}
