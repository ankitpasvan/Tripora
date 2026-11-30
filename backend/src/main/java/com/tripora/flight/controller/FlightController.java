package com.tripora.flight.controller;

import com.tripora.flight.dto.AirportDto;
import com.tripora.flight.dto.ApiResponse;
import com.tripora.flight.dto.FareDto;
import com.tripora.flight.dto.FlightDto;
import com.tripora.flight.dto.FlightSearchRequest;
import com.tripora.flight.dto.FlightSearchResponse;
import com.tripora.flight.dto.MultiCitySearchRequest;
import com.tripora.flight.service.FlightService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public flight search + lookup. No authentication required for search;
 * booking lives under /api/flight-bookings.
 */
@RestController
@RequestMapping("/api/flights")
public class FlightController {

    private final FlightService flightService;

    public FlightController(FlightService flightService) {
        this.flightService = flightService;
    }

    /** Airport autocomplete, e.g. GET /api/flights/airports?q=del */
    @GetMapping("/airports")
    public ResponseEntity<ApiResponse<List<AirportDto>>> airports(
            @RequestParam(defaultValue = "") String q) {
        return ResponseEntity.ok(ApiResponse.ok(flightService.searchAirports(q)));
    }

    /** Simple search via query params, e.g. ?origin=DEL&destination=BOM&date=2026-12-15 */
    @GetMapping("/search")
    public ResponseEntity<ApiResponse<FlightSearchResponse>> searchGet(
            @ModelAttribute FlightSearchRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(flightService.search(request)));
    }

    /** Advanced search with full filter/sort body. */
    @PostMapping("/search")
    public ResponseEntity<ApiResponse<FlightSearchResponse>> searchPost(
            @RequestBody FlightSearchRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(flightService.search(request)));
    }

    /** Multi-city: one result set per leg. */
    @PostMapping("/search/multi-city")
    public ResponseEntity<ApiResponse<List<FlightSearchResponse>>> searchMultiCity(
            @RequestBody MultiCitySearchRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(flightService.searchMultiCity(request)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<FlightDto>> getFlight(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(flightService.getFlightById(id)));
    }

    /** Fare families for a flight (VALUE / CLASSIC / FLEX comparison table). */
    @GetMapping("/{id}/fares")
    public ResponseEntity<ApiResponse<List<FareDto>>> getFares(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(flightService.getFares(id)));
    }
}
