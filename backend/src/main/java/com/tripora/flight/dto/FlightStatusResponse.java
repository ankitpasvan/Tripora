package com.tripora.flight.dto;

import com.tripora.flight.entity.FlightStatus;
import java.time.LocalDateTime;

/** Live flight status. All values are DEMO data from the mock provider. */
public record FlightStatusResponse(
        Long flightId,
        String flightNumber,
        String airlineCode,
        String originCode,
        String destinationCode,
        LocalDateTime scheduledDeparture,
        LocalDateTime estimatedDeparture,
        LocalDateTime scheduledArrival,
        LocalDateTime estimatedArrival,
        FlightStatus status,
        int delayMinutes,
        String terminal,
        String gate,
        String baggageBelt,
        String provider,
        boolean demo) {
}
