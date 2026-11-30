package com.tripora.train.controller;

import com.tripora.common.ApiResponse;
import com.tripora.common.UnauthorizedException;
import com.tripora.train.dto.BookingDto;
import com.tripora.train.service.TrainBookingService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * SPEC.md booking paths ({@code /api/bookings/trains/...}). The landed
 * controllers live under {@code /api/train-bookings}; these aliases exist
 * so the admin UI (and any SPEC-shaped client) can fetch/cancel a booking
 * by DEMO PNR. The {@code id} path segment is the DEMO PNR, matching what
 * {@code GET /api/admin/bookings} returns as {@code id}/{@code pnr}.
 * Admins act on any booking; other users only on their own.
 */
@RestController
@RequestMapping("/api/bookings/trains")
public class TrainBookingAliasController {

    private final TrainBookingService bookingService;

    public TrainBookingAliasController(TrainBookingService bookingService) {
        this.bookingService = bookingService;
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<BookingDto>> getBooking(@PathVariable("id") String id) {
        BookingDto booking = isAdmin()
                ? bookingService.getBookingForAdmin(id)
                : bookingService.getBooking(id, currentUserEmail());
        return ResponseEntity.ok(ApiResponse.ok(booking));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<BookingDto>> cancelBooking(@PathVariable("id") String id) {
        BookingDto booking = isAdmin()
                ? bookingService.cancelBookingForAdmin(id)
                : bookingService.cancelBooking(id, currentUserEmail());
        return ResponseEntity.ok(ApiResponse.ok(booking, "Booking cancelled."));
    }

    private static boolean isAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private static String currentUserEmail() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(String.valueOf(authentication.getPrincipal()))) {
            throw new UnauthorizedException("Authentication required — please log in");
        }
        return authentication.getName();
    }
}
