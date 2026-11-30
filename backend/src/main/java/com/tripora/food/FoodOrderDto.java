package com.tripora.food;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** Public read model for a food order. {@code demo} is always true for now. */
public record FoodOrderDto(
        String orderNo,
        String trainPnr,
        String deliveryStation,
        String restaurantName,
        List<FoodOrderItemDto> items,
        BigDecimal totalAmount,
        FoodOrderStatus status,
        String paymentRef,
        Integer rating,
        String ratingComment,
        Instant createdAt,
        boolean demo
) {
    public static FoodOrderDto from(FoodOrder order, ObjectMapper mapper) {
        List<FoodOrderItemDto> items;
        try {
            items = mapper.readValue(order.getItemsJson(),
                    new TypeReference<List<FoodOrderItemDto>>() {
                    });
        } catch (Exception e) {
            items = List.of();
        }
        return new FoodOrderDto(
                order.getOrderNo(), order.getTrainPnr(), order.getDeliveryStation(),
                order.getRestaurant().getName(), items, order.getTotalAmount(),
                order.getStatus(), order.getPaymentRef(), order.getRating(),
                order.getRatingComment(), order.getCreatedAt(), true);
    }
}
