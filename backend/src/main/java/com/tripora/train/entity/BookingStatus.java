package com.tripora.train.entity;

/**
 * Lifecycle of a train booking.
 *
 * <ul>
 *   <li>{@code PENDING} — created, seat held for 15 minutes awaiting payment
 *       confirmation. Expires to {@code CANCELLED} when the hold lapses.</li>
 *   <li>{@code CONFIRMED} — payment confirmed (demo) and berth allocated.</li>
 *   <li>{@code CANCELLED} — cancelled by the user or expired unconfirmed.</li>
 * </ul>
 */
public enum BookingStatus {
    PENDING,
    CONFIRMED,
    CANCELLED
}
