package com.tripora.admin;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripora.admin.dto.AdminUserView;
import com.tripora.audit.AuditLogService;
import com.tripora.common.ApiResponse;
import com.tripora.common.BadRequestException;
import com.tripora.common.ResourceNotFoundException;
import com.tripora.food.FoodOrder;
import com.tripora.food.FoodOrderRepository;
import com.tripora.food.FoodOrderStatus;
import com.tripora.payment.PaymentRepository;
import com.tripora.payment.PaymentStatus;
import com.tripora.payment.dto.PaymentResponse;
import com.tripora.refund.RefundRepository;
import com.tripora.refund.RefundService;
import com.tripora.refund.RefundStatus;
import com.tripora.refund.dto.RefundResponse;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Admin-only operations. Every mutating call is recorded in the audit log.
 *
 * <p>Booking tables live in the train/flight modules owned by other workers.
 * The real contract (entity classes) is {@code train_bookings(pnr, user_email,
 * status, total_fare, created_at)} and {@code flight_bookings(pnr, user_id,
 * status, total_amount, created_at)}; if a table is not migrated yet the
 * bookings endpoint returns an empty list rather than failing the admin UI.</p>
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminUserService adminUserService;
    private final RefundService refundService;
    private final RefundRepository refundRepository;
    private final FoodOrderRepository foodOrderRepository;
    private final PaymentRepository paymentRepository;
    private final JdbcTemplate jdbcTemplate;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    @Value("${app.demo-mode:true}")
    private boolean demoMode;

    public AdminController(AdminUserService adminUserService,
                           RefundService refundService,
                           RefundRepository refundRepository,
                           FoodOrderRepository foodOrderRepository,
                           PaymentRepository paymentRepository,
                           JdbcTemplate jdbcTemplate,
                           AuditLogService auditLogService,
                           ObjectMapper objectMapper) {
        this.adminUserService = adminUserService;
        this.refundService = refundService;
        this.refundRepository = refundRepository;
        this.foodOrderRepository = foodOrderRepository;
        this.paymentRepository = paymentRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.auditLogService = auditLogService;
        this.objectMapper = objectMapper;
    }

    // ---- Overview (SPEC.md; used by the admin dashboard) ----

    /** Live counts from the database; empty tables report zero. */
    @GetMapping("/overview")
    public ResponseEntity<ApiResponse<Map<String, Object>>> overview() {
        long trainBookings = safeCount("SELECT COUNT(*) FROM train_bookings");
        long flightBookings = safeCount("SELECT COUNT(*) FROM flight_bookings");
        BigDecimal revenue = paymentRepository.totalSuccessfulRevenue();
        List<Map<String, Object>> allBookings = listBookingsInternal();
        Map<String, Object> data = new HashMap<>();
        data.put("totalUsers", adminUserService.countUsers());
        data.put("trainBookings", trainBookings);
        data.put("flightBookings", flightBookings);
        data.put("totalBookings", trainBookings + flightBookings);
        data.put("totalRevenue", revenue == null ? BigDecimal.ZERO : revenue);
        data.put("pendingComplaints", safeCount(
                "SELECT COUNT(*) FROM complaints WHERE status IN ('OPEN', 'IN_PROGRESS')"));
        data.put("pendingRefunds",
                refundRepository.countByStatus(RefundStatus.REQUESTED)
                        + refundRepository.countByStatus(RefundStatus.PROCESSING));
        data.put("recentBookings", allBookings.stream().limit(5).toList());
        return ResponseEntity.ok(ApiResponse.ok(data));
    }

    private long safeCount(String sql) {
        try {
            Long count = jdbcTemplate.queryForObject(sql, Long.class);
            return count == null ? 0 : count;
        } catch (DataAccessException e) {
            return 0;
        }
    }

    // ---- Platform settings (admin UI reads these; demo mode is real config) ----

    @GetMapping("/settings")
    public ResponseEntity<ApiResponse<Map<String, Object>>> settings() {
        return ResponseEntity.ok(ApiResponse.ok(settingsMap()));
    }

    /** Alias: the admin UI falls back to /config when /settings is absent. */
    @GetMapping("/config")
    public ResponseEntity<ApiResponse<Map<String, Object>>> config() {
        return ResponseEntity.ok(ApiResponse.ok(settingsMap()));
    }

    private Map<String, Object> settingsMap() {
        return Map.of(
                "demoMode", demoMode,
                "providerModes", Map.of(
                        "rail", "MOCK",
                        "flight", "MOCK",
                        "food", "MOCK",
                        "payment", "RAZORPAY_TEST"),
                "featureFlags", Map.of());
    }

    // ---- Users ----

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<AdminUserView>>> listUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(adminUserService.listUsers(page, size)));
    }

    @PutMapping("/users/{id}/disable")
    public ResponseEntity<ApiResponse<String>> disableUser(
            @PathVariable String id, Authentication authentication) {
        adminUserService.setEnabled(id, false);
        auditLogService.log(authentication.getName(), "USER_DISABLE", "USER", id,
                "Admin disabled user " + id);
        return ResponseEntity.ok(ApiResponse.ok("ok", "User disabled"));
    }

    @PutMapping("/users/{id}/enable")
    public ResponseEntity<ApiResponse<String>> enableUser(
            @PathVariable String id, Authentication authentication) {
        adminUserService.setEnabled(id, true);
        auditLogService.log(authentication.getName(), "USER_ENABLE", "USER", id,
                "Admin enabled user " + id);
        return ResponseEntity.ok(ApiResponse.ok("ok", "User enabled"));
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<ApiResponse<String>> setUserStatus(
            @PathVariable String id, @RequestBody UserStatusRequest body,
            Authentication authentication) {
        if (body == null || body.enabled() == null) {
            throw new BadRequestException("Field 'enabled' is required");
        }
        adminUserService.setEnabled(id, body.enabled());
        auditLogService.log(authentication.getName(),
                body.enabled() ? "USER_ENABLE" : "USER_DISABLE", "USER", id,
                "Admin set user " + id + " enabled=" + body.enabled());
        return ResponseEntity.ok(ApiResponse.ok("ok",
                body.enabled() ? "User enabled" : "User disabled"));
    }

    /** Payload for {@code PUT /api/admin/users/{id}/status}. */
    public record UserStatusRequest(Boolean enabled) {
    }

    // ---- Bookings (read-only, across train + flight tables) ----

    @GetMapping("/bookings")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listBookings() {
        return ResponseEntity.ok(ApiResponse.ok(listBookingsInternal()));
    }

    private List<Map<String, Object>> listBookingsInternal() {
        List<Map<String, Object>> bookings = new ArrayList<>();
        bookings.addAll(queryBookings(
                "SELECT pnr AS ref, user_email, status, total_fare, created_at "
                        + "FROM train_bookings ORDER BY created_at DESC LIMIT 200", "TRAIN"));
        bookings.addAll(queryBookings(
                "SELECT pnr AS ref, CAST(user_id AS VARCHAR) AS user_email, status, "
                        + "total_amount AS total_fare, created_at "
                        + "FROM flight_bookings ORDER BY created_at DESC LIMIT 200", "FLIGHT"));
        return bookings;
    }

    private List<Map<String, Object>> queryBookings(String sql, String type) {
        try {
            return jdbcTemplate.query(sql, (rs, rowNum) -> {
                Map<String, Object> row = new HashMap<>();
                String ref = rs.getString("ref");
                row.put("type", type);
                // The admin UI addresses a booking by b.id and shows b.pnr;
                // both are the DEMO PNR here.
                row.put("id", ref);
                row.put("pnr", ref);
                row.put("ref", ref);
                row.put("userEmail", rs.getString("user_email"));
                row.put("status", rs.getString("status"));
                row.put("amount", rs.getBigDecimal("total_fare"));
                row.put("createdAt", rs.getTimestamp("created_at"));
                return row;
            });
        } catch (DataAccessException e) {
            return List.of();
        }
    }

    // ---- Food orders (admin view of demo orders) ----

    @GetMapping("/food-orders")
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listFoodOrders() {
        List<Map<String, Object>> orders = foodOrderRepository
                .findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(this::foodOrderView)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(orders));
    }

    @PutMapping("/food-orders/{id}/status")
    @Transactional
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateFoodOrderStatus(
            @PathVariable String id, @RequestBody Map<String, String> body,
            Authentication authentication) {
        String statusRaw = body == null ? null : body.get("status");
        if (statusRaw == null || statusRaw.isBlank()) {
            throw new BadRequestException("Field 'status' is required");
        }
        FoodOrderStatus status;
        try {
            status = FoodOrderStatus.valueOf(statusRaw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid food order status: " + statusRaw);
        }
        FoodOrder order = findFoodOrder(id);
        order.setStatus(status);
        foodOrderRepository.save(order);
        auditLogService.log(authentication.getName(), "FOOD_ORDER_STATUS", "FOOD_ORDER", id,
                "Admin set food order " + order.getOrderNo() + " to " + status);
        return ResponseEntity.ok(ApiResponse.ok(foodOrderView(order), "Food order updated"));
    }

    private FoodOrder findFoodOrder(String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid food order id: " + id);
        }
        return foodOrderRepository.findById(uuid)
                .orElseThrow(() -> new ResourceNotFoundException("Food order not found: " + id));
    }

    private Map<String, Object> foodOrderView(FoodOrder order) {
        List<?> items = List.of();
        try {
            items = objectMapper.readValue(order.getItemsJson(), List.class);
        } catch (Exception ignored) {
            // Keep the order viewable even if stored items JSON is malformed.
        }
        Map<String, Object> row = new HashMap<>();
        row.put("id", order.getId().toString());
        row.put("orderNo", order.getOrderNo());
        row.put("orderNumber", order.getOrderNo());
        row.put("pnr", order.getTrainPnr());
        row.put("userEmail", order.getUserEmail());
        row.put("station", order.getDeliveryStation());
        row.put("stationCode", order.getDeliveryStation());
        row.put("restaurantName",
                order.getRestaurant() == null ? null : order.getRestaurant().getName());
        row.put("items", items);
        row.put("totalAmount", order.getTotalAmount());
        row.put("amount", order.getTotalAmount());
        row.put("status", order.getStatus().name());
        row.put("createdAt", order.getCreatedAt());
        return row;
    }

    // ---- Refunds ----

    @GetMapping("/refunds")
    public ResponseEntity<ApiResponse<List<RefundResponse>>> listRefunds(
            @RequestParam(required = false) RefundStatus status) {
        return ResponseEntity.ok(ApiResponse.ok(refundService.listAll(status)));
    }

    @PutMapping("/refunds/{id}/process")
    public ResponseEntity<ApiResponse<RefundResponse>> processRefund(
            @PathVariable Long id, @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        RefundResponse response = refundService.startProcessing(id, adminNote(body));
        auditLogService.log(authentication.getName(), "REFUND_PROCESS", "REFUND", String.valueOf(id),
                "Admin moved refund " + id + " to PROCESSING");
        return ResponseEntity.ok(ApiResponse.ok(response, "Refund moved to processing"));
    }

    @PutMapping("/refunds/{id}/complete")
    public ResponseEntity<ApiResponse<RefundResponse>> completeRefund(
            @PathVariable Long id, @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        RefundResponse response = refundService.complete(id, adminNote(body));
        auditLogService.log(authentication.getName(), "REFUND_COMPLETE", "REFUND", String.valueOf(id),
                "Admin completed refund " + id + " (demo)");
        return ResponseEntity.ok(ApiResponse.ok(response, "Refund completed (demo)"));
    }

    @PutMapping("/refunds/{id}/reject")
    public ResponseEntity<ApiResponse<RefundResponse>> rejectRefund(
            @PathVariable Long id, @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        RefundResponse response = refundService.reject(id, adminNote(body));
        auditLogService.log(authentication.getName(), "REFUND_REJECT", "REFUND", String.valueOf(id),
                "Admin rejected refund " + id);
        return ResponseEntity.ok(ApiResponse.ok(response, "Refund rejected"));
    }

    /**
     * Single status endpoint for the admin UI ({@code {status, note}}).
     * APPROVED/COMPLETED completes the refund, REJECTED rejects it,
     * PROCESSING moves it to processing. Delegates to the same service
     * methods as the granular endpoints above.
     */
    @PutMapping("/refunds/{id}")
    public ResponseEntity<ApiResponse<RefundResponse>> updateRefund(
            @PathVariable Long id, @RequestBody(required = false) Map<String, String> body,
            Authentication authentication) {
        String statusRaw = body == null ? null : body.get("status");
        if (statusRaw == null || statusRaw.isBlank()) {
            throw new BadRequestException("Field 'status' is required");
        }
        String note = adminNote(body);
        RefundResponse response = switch (statusRaw.trim().toUpperCase()) {
            case "APPROVED", "COMPLETED" -> {
                auditLogService.log(authentication.getName(), "REFUND_COMPLETE", "REFUND",
                        String.valueOf(id), "Admin completed refund " + id + " (demo)");
                yield refundService.complete(id, note);
            }
            case "REJECTED" -> {
                auditLogService.log(authentication.getName(), "REFUND_REJECT", "REFUND",
                        String.valueOf(id), "Admin rejected refund " + id);
                yield refundService.reject(id, note);
            }
            case "PROCESSING" -> {
                auditLogService.log(authentication.getName(), "REFUND_PROCESS", "REFUND",
                        String.valueOf(id), "Admin moved refund " + id + " to PROCESSING");
                yield refundService.startProcessing(id, note);
            }
            default -> throw new BadRequestException("Invalid refund status: " + statusRaw);
        };
        return ResponseEntity.ok(ApiResponse.ok(response, "Refund updated"));
    }

    // ---- Payments ----

    @GetMapping("/payments")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> listPayments(
            @RequestParam(required = false) PaymentStatus status) {
        List<PaymentResponse> result = (status == null
                ? paymentRepository.findAll()
                : paymentRepository.findByStatusOrderByCreatedAtDesc(status)).stream()
                .map(PaymentResponse::from).toList();
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/payments/{id}")
    public ResponseEntity<ApiResponse<PaymentResponse>> getPayment(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(PaymentResponse.from(
                paymentRepository.findById(id)
                        .orElseThrow(() -> new IllegalArgumentException("Payment not found: " + id)))));
    }

    private String adminNote(Map<String, String> body) {
        return body == null ? null : body.get("adminNote");
    }
}
