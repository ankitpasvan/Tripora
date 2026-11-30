package com.tripora.train.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Public view of a train booking. {@code demo} is always true for now. */
public record BookingDto(
        Long bookingId,
        String pnr,
        Long trainId,
        String trainNumber,
        String trainName,
        String sourceCode,
        String destinationCode,
        LocalDate journeyDate,
        String travelClass,
        int passengerCount,
        List<BookingRequest.PassengerRequest> passengers,
        BigDecimal totalFare,
        String status,
        String holdExpiresAt,
        String refundStatus,
        BigDecimal refundAmount,
        boolean demo,
        String provider,
        String createdAt) {
}
