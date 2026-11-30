package com.tripora.train.dto;

import com.tripora.rail.Availability;

import java.math.BigDecimal;

/**
 * Availability of one class on one train for one journey date.
 * Mirrors the ixigo-style decision data: status + fare + confirmation
 * chance are shown inline on the result card, never behind a second click.
 */
public record AvailabilityDto(
        String travelClass,
        String status,
        int availableSeats,
        Integer waitlistNumber,
        Integer racNumber,
        Integer confirmationChancePercent,
        BigDecimal fare,
        boolean demo,
        String provider,
        String message) {

    public static AvailabilityDto from(Availability availability, String travelClass) {
        return new AvailabilityDto(
                travelClass,
                availability.status(),
                availability.availableSeats(),
                availability.waitlistNumber(),
                availability.racNumber(),
                availability.confirmationChancePercent(),
                availability.fare(),
                availability.demo(),
                availability.provider(),
                availability.message());
    }
}
