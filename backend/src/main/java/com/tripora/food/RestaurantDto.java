package com.tripora.food;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/** Public read model for a restaurant. */
public record RestaurantDto(
        UUID id,
        String stationCode,
        String name,
        String cuisine,
        boolean vegOnly,
        BigDecimal rating,
        String fssaiLicence,
        BigDecimal deliveryFee,
        BigDecimal minOrder,
        boolean demo
) {
    public static RestaurantDto from(Restaurant r) {
        return new RestaurantDto(
                r.getId(), r.getStationCode(), r.getName(), r.getCuisine(),
                r.isVegOnly(), r.getRating(), r.getFssaiLicence(),
                r.getDeliveryFee(), r.getMinOrder(), true);
    }
}
