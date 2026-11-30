package com.tripora.tracking.dto;

import java.time.LocalDate;

/**
 * Live running status for a train on a date.
 *
 * <p>DEMO: the position is <em>simulated</em> from the seeded schedule plus a
 * deterministic delay estimate — it is not real GPS data. {@code demo=true}
 * and the disclaimer must be shown by the frontend.</p>
 */
public record LiveStatusDto(
        String trainNumber,
        String trainName,
        LocalDate journeyDate,
        /** SCHEDULED, RUNNING, ARRIVED. */
        String status,
        String currentStationCode,
        String currentStationName,
        String nextStationCode,
        String nextStationName,
        /** ISO-8601 date-time of expected arrival at the next station, or null. */
        String etaNextStation,
        int delayMinutes,
        /** Platform at the current station (demo), or null before departure. */
        String platform,
        /** Journey progress 0–100 (time-based, demo). */
        int progressPercent,
        String lastUpdatedAt,
        boolean demo,
        String provider,
        String disclaimer) {
}
