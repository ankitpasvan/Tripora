package com.tripora.train.controller;

import com.tripora.common.ApiResponse;
import com.tripora.common.UnauthorizedException;
import com.tripora.train.dto.BookingDto;
import com.tripora.train.dto.BookingRequest;
import com.tripora.train.dto.RefundStatusDto;
import com.tripora.train.dto.TicketDto;
import com.tripora.train.service.TrainBookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Authenticated train-booking endpoints (JWT Bearer required).
 *
 * <p>Flow: {@code POST /api/train-bookings} creates a PENDING booking with a
 * 15-minute hold → {@code POST .../confirm} confirms it (demo payment) →
 * {@code GET .../ticket} shows the ticket. Cancel any time before departure;
 * refund follows the demo policy (90% / 50% / 25% by hours to departure).</p>
 *
 * <p>The authenticated user is the JWT principal name (the user's email, as
 * set by the auth module's JWT filter). Bookings are owned per email.</p>
 */
@RestController
@RequestMapping("/api/train-bookings")
@Tag(name = "Train Bookings", description = "Train booking, confirmation, cancellation, refund and ticket (demo)")
public class TrainBookingController {

    private final TrainBookingService bookingService;

    public TrainBookingController(TrainBookingService bookingService) {
        this.bookingService = bookingService;
    }

    @Operation(summary = "Create a train booking (PENDING, 15-min hold). Idempotent via Idempotency-Key header.")
    @PostMapping
    public ResponseEntity<ApiResponse<BookingDto>> createBooking(
            @Valid @RequestBody BookingRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        String email = currentUserEmail();
        var result = bookingService.createBooking(email, request, idempotencyKey);
        BookingDto booking = result.booking();
        return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK)
                .body(ApiResponse.created(booking,
                        result.created()
                                ? "Booking created (PENDING) — confirm within 15 minutes. "
                                + "PNR " + booking.pnr() + " is a DEMO PNR, not a real IRCTC PNR."
                                : "Duplicate request — returning the original booking."));
    }

    @Operation(summary = "List my train bookings (newest first)")
    @GetMapping
    public ResponseEntity<ApiResponse<List<BookingDto>>> listBookings() {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.listBookings(currentUserEmail())));
    }

    @Operation(summary = "Get one booking by PNR")
    @GetMapping("/{pnr}")
    public ResponseEntity<ApiResponse<BookingDto>> getBooking(@PathVariable("pnr") String pnr) {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.getBooking(pnr, currentUserEmail())));
    }

    @Operation(summary = "Confirm a PENDING booking while its 15-minute hold is alive (demo payment)")
    @PostMapping("/{pnr}/confirm")
    public ResponseEntity<ApiResponse<BookingDto>> confirmBooking(@PathVariable("pnr") String pnr) {
        BookingDto booking = bookingService.confirmBooking(pnr, currentUserEmail());
        return ResponseEntity.ok(ApiResponse.ok(booking, "Booking confirmed — demo ticket issued."));
    }

    @Operation(summary = "Cancel a booking and initiate a demo refund")
    @PostMapping("/{pnr}/cancel")
    public ResponseEntity<ApiResponse<BookingDto>> cancelBooking(@PathVariable("pnr") String pnr) {
        BookingDto booking = bookingService.cancelBooking(pnr, currentUserEmail());
        return ResponseEntity.ok(ApiResponse.ok(booking, "Booking cancelled."));
    }

    @Operation(summary = "Refund status for a booking")
    @GetMapping("/{pnr}/refund-status")
    public ResponseEntity<ApiResponse<RefundStatusDto>> refundStatus(@PathVariable("pnr") String pnr) {
        return ResponseEntity.ok(ApiResponse.ok(
                bookingService.getRefundStatus(pnr, currentUserEmail())));
    }

    @Operation(summary = "Ticket for a booking (printable view)")
    @GetMapping("/{pnr}/ticket")
    public ResponseEntity<ApiResponse<TicketDto>> ticket(@PathVariable("pnr") String pnr) {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.getTicket(pnr, currentUserEmail())));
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
