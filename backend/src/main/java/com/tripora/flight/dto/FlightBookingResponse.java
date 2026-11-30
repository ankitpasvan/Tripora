package com.tripora.flight.dto;

import com.tripora.flight.entity.CabinClass;
import com.tripora.flight.entity.FareFamily;
import com.tripora.flight.entity.FlightBookingStatus;
import com.tripora.flight.entity.RefundStatus;
import com.tripora.flight.entity.TripType;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/** Booking response — the e-ticket view. {@code demo} mirrors the PNR rule. */
public record FlightBookingResponse(
        String pnr,
        String flightNumber,
        String airlineCode,
        String originCode,
        String destinationCode,
        LocalDateTime departure,
        LocalDateTime arrival,
        FareFamily fareFamily,
        CabinClass cabinClass,
        TripType tripType,
        Long returnFlightId,
        List<PassengerDto> passengers,
        Map<String, Integer> addons,
        String seatNumbers,
        BigDecimal totalAmount,
        String currency,
        FlightBookingStatus status,
        String paymentStatus,
        BigDecimal refundAmount,
        RefundStatus refundStatus,
        String provider,
        boolean demo,
        LocalDateTime createdAt) {
}
