package com.tripora.refund.dto;

import com.tripora.refund.Refund;
import com.tripora.refund.RefundEvent;
import com.tripora.refund.RefundStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record RefundResponse(
        Long id,
        Long paymentId,
        String bookingRef,
        BigDecimal amount,
        String currency,
        RefundStatus status,
        String reason,
        String adminNote,
        boolean demo,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<TimelineEntry> timeline
) {
    public record TimelineEntry(RefundStatus status, String note, LocalDateTime at) {
    }

    public static RefundResponse from(Refund r, List<RefundEvent> events) {
        return new RefundResponse(
                r.getId(), r.getPaymentId(), r.getBookingRef(), r.getAmount(), r.getCurrency(),
                r.getStatus(), r.getReason(), r.getAdminNote(), true,
                r.getCreatedAt(), r.getUpdatedAt(),
                events.stream()
                        .map(e -> new TimelineEntry(e.getStatus(), e.getNote(), e.getCreatedAt()))
                        .toList());
    }
}
