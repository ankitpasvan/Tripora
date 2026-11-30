package com.tripora.train.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Printable / downloadable ticket view for a booking. */
public record TicketDto(
        String pnr,
        String trainNumber,
        String trainName,
        String sourceCode,
        String sourceName,
        String destinationCode,
        String destinationName,
        LocalDate journeyDate,
        String departureTime,
        String arrivalTime,
        String travelClass,
        List<TicketPassenger> passengers,
        BigDecimal totalFare,
        String status,
        boolean demo,
        String provider,
        String issuedAt) {

    /** Passenger with the demo berth allocation for this ticket. */
    public record TicketPassenger(
            String name,
            int age,
            String gender,
            String seatInfo) {
    }
}
