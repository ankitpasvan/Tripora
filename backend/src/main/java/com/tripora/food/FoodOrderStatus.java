package com.tripora.food;

/** Lifecycle of a demo food order. Demo orders never reach a real kitchen. */
public enum FoodOrderStatus {
    PLACED,
    PREPARING,
    OUT_FOR_DELIVERY,
    DELIVERED,
    CANCELLED
}
