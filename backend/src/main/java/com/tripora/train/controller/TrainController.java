package com.tripora.train.controller;

import com.tripora.common.ApiResponse;
import com.tripora.train.dto.AvailabilityDto;
import com.tripora.train.dto.StationDto;
import com.tripora.train.dto.TrainDetailDto;
import com.tripora.train.dto.TrainSummaryDto;
import com.tripora.train.service.TrainService;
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
import java.util.List;

/**
 * Public train endpoints: station autocomplete, search, detail and
 * availability. No authentication required. All data is demo data from the
 * configured {@link com.tripora.rail.TrainProvider} — every response carries
 * {@code demo=true} and the provider name.
 */
@RestController
@RequestMapping("/api/trains")
@Tag(name = "Trains", description = "Train search, timetable and availability (demo data)")
public class TrainController {

    private final TrainService trainService;

    public TrainController(TrainService trainService) {
        this.trainService = trainService;
    }

    @Operation(summary = "Search stations by code, name or city (autocomplete)")
    @GetMapping("/stations")
    public ResponseEntity<ApiResponse<List<StationDto>>> searchStations(
            @RequestParam(value = "query", required = false) String query) {
        return ResponseEntity.ok(ApiResponse.ok(trainService.searchStations(query)));
    }

    @Operation(summary = "Search trains between stations on a date, with per-class availability")
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<TrainSummaryDto>>> searchTrains(
            @RequestParam("from") String from,
            @RequestParam("to") String to,
            @RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(value = "class", required = false) String travelClass) {
        List<TrainSummaryDto> results = trainService.searchTrains(from, to, date, travelClass);
        return ResponseEntity.ok(ApiResponse.ok(results,
                results.isEmpty()
                        ? "No trains found for this route and date (demo timetable)"
                        : "Found " + results.size() + " train(s) — demo data"));
    }

    @Operation(summary = "Train detail: route stops and per-class availability")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<TrainDetailDto>> getTrain(
            @PathVariable("id") Long id,
            @RequestParam(value = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(ApiResponse.ok(trainService.getTrainDetail(id, date)));
    }

    @Operation(summary = "Train detail by train number")
    @GetMapping("/number/{number}")
    public ResponseEntity<ApiResponse<TrainDetailDto>> getTrainByNumber(
            @PathVariable("number") String number,
            @RequestParam(value = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        var train = trainService.getTrainByNumber(number);
        return ResponseEntity.ok(ApiResponse.ok(trainService.getTrainDetail(train.getId(), date)));
    }

    @Operation(summary = "Seat availability for a train, date and class")
    @GetMapping("/{id}/availability")
    public ResponseEntity<ApiResponse<List<AvailabilityDto>>> getAvailability(
            @PathVariable("id") Long id,
            @RequestParam("date") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(value = "class", required = false) String travelClass) {
        return ResponseEntity.ok(ApiResponse.ok(
                trainService.getAvailability(id, date, travelClass)));
    }
}
