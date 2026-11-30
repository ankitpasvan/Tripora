package com.tripora.flight.controller;

import com.tripora.flight.dto.ApiResponse;
import com.tripora.flight.dto.FlightBookingRequest;
import com.tripora.flight.dto.FlightBookingResponse;
import com.tripora.flight.service.CurrentUserResolver;
import com.tripora.flight.service.FlightBookingService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Flight bookings for the authenticated user. All endpoints require the JWT
 * filter to have resolved the user (see CurrentUserResolver).
 */
@RestController
@RequestMapping("/api/flight-bookings")
public class FlightBookingController {

    private final FlightBookingService bookingService;
    private final CurrentUserResolver currentUserResolver;

    public FlightBookingController(FlightBookingService bookingService,
                                   CurrentUserResolver currentUserResolver) {
        this.bookingService = bookingService;
        this.currentUserResolver = currentUserResolver;
    }

    /**
     * Creates a booking. Send the same {@code Idempotency-Key} header (or
     * {@code idempotencyKey} in the body) on retries — a duplicate key
     * returns the original booking instead of charging/booking twice.
     */
    @PostMapping
    public ResponseEntity<ApiResponse<FlightBookingResponse>> create(
            HttpServletRequest httpRequest,
            @RequestBody FlightBookingRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        UUID userId = currentUserResolver.resolveUserId(httpRequest);
        FlightBookingResponse response = bookingService.create(userId, request, idempotencyKey);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(response, "Flight booked (DEMO booking — not a real ticket)."));
    }

    /** My bookings, newest first. */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<FlightBookingResponse>>> listMine(
            HttpServletRequest httpRequest,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        UUID userId = currentUserResolver.resolveUserId(httpRequest);
        return ResponseEntity.ok(ApiResponse.ok(bookingService.listMine(userId, page, size)));
    }

    /** One booking (e-ticket view) by DEMO PNR. */
    @GetMapping("/{pnr}")
    public ResponseEntity<ApiResponse<FlightBookingResponse>> getByPnr(
            HttpServletRequest httpRequest,
            @PathVariable String pnr) {
        UUID userId = currentUserResolver.resolveUserId(httpRequest);
        return ResponseEntity.ok(ApiResponse.ok(bookingService.getByPnr(userId, pnr)));
    }

    /** Cancel + start refund. */
    @PostMapping("/{pnr}/cancel")
    public ResponseEntity<ApiResponse<FlightBookingResponse>> cancel(
            HttpServletRequest httpRequest,
            @PathVariable String pnr) {
        UUID userId = currentUserResolver.resolveUserId(httpRequest);
        return ResponseEntity.ok(ApiResponse.ok(
                bookingService.cancel(userId, pnr),
                "Booking cancelled. Refund is processing (demo)."));
    }

    /** Seat selection: {"seats":["12A","12B"]}. */
    @PostMapping("/{pnr}/seats")
    public ResponseEntity<ApiResponse<FlightBookingResponse>> selectSeats(
            HttpServletRequest httpRequest,
            @PathVariable String pnr,
            @RequestBody Map<String, List<String>> body) {
        UUID userId = currentUserResolver.resolveUserId(httpRequest);
        List<String> seats = body == null ? List.of() : body.getOrDefault("seats", List.of());
        return ResponseEntity.ok(ApiResponse.ok(
                bookingService.selectSeats(userId, pnr, seats), "Seats selected."));
    }
}
