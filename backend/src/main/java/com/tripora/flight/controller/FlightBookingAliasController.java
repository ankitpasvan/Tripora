package com.tripora.flight.controller;

import com.tripora.flight.dto.ApiResponse;
import com.tripora.flight.dto.FlightBookingResponse;
import com.tripora.flight.service.CurrentUserResolver;
import com.tripora.flight.service.FlightBookingService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * SPEC.md booking paths ({@code /api/bookings/flights/...}). The landed
 * controllers live under {@code /api/flight-bookings}; these aliases exist
 * so the admin UI (and any SPEC-shaped client) can fetch/cancel a booking
 * by DEMO PNR. The {@code id} path segment is the DEMO PNR, matching what
 * {@code GET /api/admin/bookings} returns as {@code id}/{@code pnr}.
 * Admins act on any booking; other users only on their own.
 */
@RestController
@RequestMapping("/api/bookings/flights")
public class FlightBookingAliasController {

    private final FlightBookingService bookingService;
    private final CurrentUserResolver currentUserResolver;

    public FlightBookingAliasController(FlightBookingService bookingService,
                                        CurrentUserResolver currentUserResolver) {
        this.bookingService = bookingService;
        this.currentUserResolver = currentUserResolver;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<FlightBookingResponse>> getBooking(
            HttpServletRequest httpRequest, @PathVariable("id") String id) {
        FlightBookingResponse booking = isAdmin()
                ? bookingService.getByPnrForAdmin(id)
                : bookingService.getByPnr(currentUserResolver.resolveUserId(httpRequest), id);
        return ResponseEntity.ok(ApiResponse.ok(booking));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<FlightBookingResponse>> cancelBooking(
            HttpServletRequest httpRequest, @PathVariable("id") String id) {
        FlightBookingResponse booking = isAdmin()
                ? bookingService.cancelForAdmin(id)
                : bookingService.cancel(currentUserResolver.resolveUserId(httpRequest), id);
        return ResponseEntity.ok(ApiResponse.ok(booking,
                "Booking cancelled. Refund is processing (demo)."));
    }

    private static boolean isAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }
}
