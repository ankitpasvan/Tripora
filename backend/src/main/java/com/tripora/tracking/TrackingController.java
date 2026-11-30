package com.tripora.tracking;

import com.tripora.common.ApiResponse;
import com.tripora.tracking.dto.LiveStatusDto;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * Public live train tracking. No authentication required.
 *
 * <p>DEMO: the position is simulated from the seeded timetable plus a
 * deterministic delay estimate — not real GPS data. The response carries
 * {@code demo=true} and a disclaimer; the frontend must show it.</p>
 */
@RestController
@RequestMapping("/api/trains")
@Tag(name = "Live Tracking", description = "Simulated live train running status (demo)")
public class TrackingController {

    private final TrackingService trackingService;

    public TrackingController(TrackingService trackingService) {
        this.trackingService = trackingService;
    }

    @Operation(summary = "Live running status of a train (simulated demo position)")
    @GetMapping("/{number}/live")
    public ResponseEntity<ApiResponse<LiveStatusDto>> getLiveStatus(
            @PathVariable("number") String number,
            @RequestParam(value = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        LiveStatusDto status = trackingService.getLiveStatus(number, date);
        return ResponseEntity.ok(ApiResponse.ok(status,
                "Demo live status — simulated from the timetable, not real GPS data."));
    }
}
