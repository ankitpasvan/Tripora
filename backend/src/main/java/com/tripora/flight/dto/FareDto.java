package com.tripora.flight.dto;

import com.tripora.flight.entity.FareFamily;
import java.math.BigDecimal;

/** One fare family on a flight — the fare-comparison table row. */
public record FareDto(
        FareFamily family,
        int cabinBagKg,
        int checkinBagKg,
        BigDecimal cancelFee,
        BigDecimal changeFee,
        boolean seatIncluded,
        boolean mealIncluded,
        BigDecimal price) {
}
