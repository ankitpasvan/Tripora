package com.tripora.rail;

import java.math.BigDecimal;

/**
 * Availability of one class on one train for one journey date, as returned
 * by a {@link TrainProvider}.
 *
 * <ul>
 *   <li>{@code AVL} — seats available, {@code availableSeats} &gt; 0.</li>
 *   <li>{@code RAC} — reservation against cancellation, {@code racNumber} set.</li>
 *   <li>{@code WL} — waitlisted, {@code waitlistNumber} set and a
 *       {@code confirmationChancePercent} estimate (0–100).</li>
 * </ul>
 */
public record Availability(
        String status,
        int availableSeats,
        Integer waitlistNumber,
        Integer racNumber,
        Integer confirmationChancePercent,
        BigDecimal fare,
        boolean demo,
        String provider) {

    public String message() {
        return switch (status) {
            case "AVL" -> availableSeats + " seat(s) available";
            case "RAC" -> "RAC " + racNumber + " — likely to confirm";
            case "WL" -> "Waitlist " + waitlistNumber
                    + " — " + confirmationChancePercent + "% chance of confirmation";
            default -> status;
        };
    }
}
