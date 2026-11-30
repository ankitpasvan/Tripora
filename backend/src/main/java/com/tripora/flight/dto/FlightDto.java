package com.tripora.flight.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * One flight option in a search response. {@code demo} is true whenever the
 * data comes from the mock provider or Duffel test mode — the frontend must
 * show a visible "Demo" badge and never present it as a real ticket.
 */
public record FlightDto(
        Long id,
        String flightNumber,
        String airlineCode,
        String airlineName,
        String originCode,
        String originCity,
        String destinationCode,
        String destinationCity,
        LocalDateTime departure,
        LocalDateTime arrival,
        int durationMinutes,
        int stops,
        String stopInfo,
        String aircraft,
        BigDecimal basePrice,
        List<FareDto> fares,
        String offerId,
        String provider,
        boolean demo) {
}
