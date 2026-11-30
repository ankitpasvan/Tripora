package com.tripora.train.dto;

import java.math.BigDecimal;

/** Refund state for a (cancelled) booking. Demo only — no real money moves. */
public record RefundStatusDto(
        String pnr,
        String bookingStatus,
        BigDecimal refundAmount,
        String refundStatus,
        String timeline,
        boolean demo) {
}
