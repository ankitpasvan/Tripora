package com.tripora.flight.controller;

import com.tripora.flight.dto.ApiResponse;
import com.tripora.flight.dto.CheckinResponse;
import com.tripora.flight.dto.FlightStatusResponse;
import com.tripora.flight.service.CurrentUserResolver;
import com.tripora.flight.service.FlightStatusService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Live flight status (demo) + web check-in help. */
@RestController
@RequestMapping("/api/flights")
public class FlightStatusController {

    private final FlightStatusService statusService;
    private final CurrentUserResolver currentUserResolver;

    public FlightStatusController(FlightStatusService statusService,
                                  CurrentUserResolver currentUserResolver) {
        this.statusService = statusService;
        this.currentUserResolver = currentUserResolver;
    }

    /** Status, terminal, gate, delay and baggage belt for a flight (demo data). */
    @GetMapping("/{id}/status")
    public ResponseEntity<ApiResponse<FlightStatusResponse>> getStatus(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(statusService.getStatus(id)));
    }

    /** Web check-in help for one of my bookings, by DEMO PNR. */
    @GetMapping("/{pnr}/checkin")
    public ResponseEntity<ApiResponse<CheckinResponse>> getCheckin(
            HttpServletRequest httpRequest,
            @PathVariable String pnr) {
        UUID userId = currentUserResolver.resolveUserId(httpRequest);
        return ResponseEntity.ok(ApiResponse.ok(statusService.getCheckin(userId, pnr)));
    }
}
