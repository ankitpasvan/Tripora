package com.tripora.flight.dto;

import java.util.List;

/** Search response. {@code inbound} is only populated for round trips. */
public record FlightSearchResponse(
        List<FlightDto> outbound,
        List<FlightDto> inbound,
        String provider,
        boolean demo,
        String message) {
}
