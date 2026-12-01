package com.tripora.dashboard;

import com.tripora.common.ApiResponse;
import com.tripora.common.UnauthorizedException;
import com.tripora.flight.service.CurrentUserResolver;
import com.tripora.flight.service.FlightBookingService;
import com.tripora.notification.NotificationService;
import com.tripora.train.service.TrainBookingService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Unified travel dashboard (SPEC.md: GET /api/dashboard).
 *
 * <p>Aggregates the signed-in user's own bookings — train bookings, flight
 * bookings and unread notification count — so the dashboard page has one
 * call instead of three. All data is DEMO data (see SPEC.md); nothing here
 * is a real ticket.
 */
@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final TrainBookingService trainBookingService;
    private final FlightBookingService flightBookingService;
    private final CurrentUserResolver currentUserResolver;
    private final NotificationService notificationService;

    public DashboardController(
            TrainBookingService trainBookingService,
            FlightBookingService flightBookingService,
            CurrentUserResolver currentUserResolver,
            NotificationService notificationService) {
        this.trainBookingService = trainBookingService;
        this.flightBookingService = flightBookingService;
        this.currentUserResolver = currentUserResolver;
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> dashboard(HttpServletRequest request) {
        String email = currentUserEmail();
        UUID userId = currentUserResolver.resolveUserId(request);

        var trainBookings = trainBookingService.listBookings(email);
        var flightBookings = flightBookingService.listMine(userId, 0, 20).getContent();
        long unread = notificationService.unreadCount(email);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("email", email);
        data.put("trainBookings", trainBookings);
        data.put("flightBookings", flightBookings);
        data.put("totalBookings", trainBookings.size() + flightBookings.size());
        data.put("unreadNotifications", unread);
        data.put("demo", true);
        return ResponseEntity.ok(ApiResponse.ok(data, "Dashboard — demo data"));
    }

    private String currentUserEmail() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            throw new UnauthorizedException("Authentication required — please log in");
        }
        return authentication.getName();
    }
}
