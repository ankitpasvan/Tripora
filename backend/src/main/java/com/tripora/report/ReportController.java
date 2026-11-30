package com.tripora.report;

import com.tripora.admin.AdminUserService;
import com.tripora.common.ApiResponse;
import com.tripora.notification.NotificationRepository;
import com.tripora.payment.PaymentRepository;
import com.tripora.payment.PaymentStatus;
import com.tripora.refund.RefundRepository;
import com.tripora.refund.RefundStatus;
import com.tripora.report.dto.ReportSummaryResponse;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin reports. All figures come from live database rows; empty tables
 * report zero. Booking-table counts are defensive: if the train/flight
 * modules have not migrated their tables yet, those counts are zero.
 */
@RestController
@RequestMapping("/api/admin/reports")
@PreAuthorize("hasRole('ADMIN')")
public class ReportController {

    private final AdminUserService adminUserService;
    private final PaymentRepository paymentRepository;
    private final RefundRepository refundRepository;
    private final NotificationRepository notificationRepository;
    private final JdbcTemplate jdbcTemplate;

    public ReportController(AdminUserService adminUserService,
                            PaymentRepository paymentRepository,
                            RefundRepository refundRepository,
                            NotificationRepository notificationRepository,
                            JdbcTemplate jdbcTemplate) {
        this.adminUserService = adminUserService;
        this.paymentRepository = paymentRepository;
        this.refundRepository = refundRepository;
        this.notificationRepository = notificationRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<ReportSummaryResponse>> summary() {
        BigDecimal revenue = paymentRepository.totalSuccessfulRevenue();
        BigDecimal refunded = refundRepository.totalCompletedRefunds();
        ReportSummaryResponse summary = new ReportSummaryResponse(
                adminUserService.countUsers(),
                safeCount("SELECT COUNT(*) FROM train_bookings"),
                safeCount("SELECT COUNT(*) FROM flight_bookings"),
                paymentRepository.count(),
                paymentRepository.countByStatus(PaymentStatus.SUCCESS),
                paymentRepository.countByStatus(PaymentStatus.FAILED),
                revenue == null ? BigDecimal.ZERO : revenue,
                refundRepository.count(),
                refundRepository.countByStatus(RefundStatus.REQUESTED)
                        + refundRepository.countByStatus(RefundStatus.PROCESSING),
                refundRepository.countByStatus(RefundStatus.COMPLETED),
                refunded == null ? BigDecimal.ZERO : refunded,
                notificationRepository.count(),
                true);
        return ResponseEntity.ok(ApiResponse.ok(summary));
    }

    /** Daily revenue from SUCCESSFUL demo payments only, newest first. */
    @GetMapping("/revenue-by-day")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> revenueByDay(
            @RequestParam(defaultValue = "30") int days) {
        int safeDays = Math.min(Math.max(days, 1), 365);
        java.time.LocalDate cutoff = java.time.LocalDate.now().minusDays(safeDays);
        String sql = "SELECT DATE(created_at) AS day, COUNT(*) AS payments, "
                + "COALESCE(SUM(amount), 0) AS revenue FROM payments "
                + "WHERE status = 'SUCCESS' AND DATE(created_at) >= ? "
                + "GROUP BY DATE(created_at) ORDER BY day DESC";
        List<Map<String, Object>> rows;
        try {
            rows = jdbcTemplate.queryForList(sql, cutoff);
        } catch (DataAccessException e) {
            rows = List.of();
        }
        return ResponseEntity.ok(ApiResponse.ok(rows));
    }

    private long safeCount(String sql) {
        try {
            Long count = jdbcTemplate.queryForObject(sql, Long.class);
            return count == null ? 0 : count;
        } catch (DataAccessException e) {
            return 0;
        }
    }
}
