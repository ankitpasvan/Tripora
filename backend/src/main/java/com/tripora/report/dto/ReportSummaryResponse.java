package com.tripora.report.dto;

import java.math.BigDecimal;

/**
 * Platform summary computed from REAL database rows only. Every count is
 * zero when the underlying table is empty — no seeded or invented numbers.
 */
public record ReportSummaryResponse(
        long totalUsers,
        long totalTrainBookings,
        long totalFlightBookings,
        long totalPayments,
        long successfulPayments,
        long failedPayments,
        BigDecimal totalRevenue,
        long totalRefunds,
        long pendingRefunds,
        long completedRefunds,
        BigDecimal totalRefundedAmount,
        long totalNotifications,
        boolean demo
) {
}
