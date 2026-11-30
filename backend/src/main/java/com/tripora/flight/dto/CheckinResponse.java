package com.tripora.flight.dto;

import java.time.LocalDateTime;
import java.util.List;

/** Web check-in help for one booking (PNR). */
public record CheckinResponse(
        String pnr,
        String flightNumber,
        String airlineCode,
        LocalDateTime departure,
        LocalDateTime checkinOpensAt,
        LocalDateTime checkinClosesAt,
        boolean checkinAvailable,
        boolean boardingPassAvailable,
        String checkinUrl,
        List<String> availableSeats,
        String provider,
        boolean demo,
        String note) {
}
