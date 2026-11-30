package com.tripora;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * FlightSearchTests — Worker 12 (QA).
 * Landed contract (FlightController/FlightService/MockFlightProvider, verified 2026-12-01):
 * - GET /api/flights/search?origin&destination&date&tripType&returnDate&cabin&passengers
 *   -> 200, data {outbound:[FlightDto], inbound:[FlightDto]|null, provider, demo, message}.
 *   FlightDto {id, flightNumber, airlineCode, airlineName, originCode, destinationCode,
 *   departure, arrival, durationMinutes, stops, basePrice, fares[], demo}.
 * - GET /api/flights/airports?q= -> 200, data[] of AirportDto.
 * - Mock provider is in-memory with hardcoded DEL->BOM / DEL->BLR / BOM->MAA /
 *   DEL->HYD / BLR->CCU / DEL->MAA / HYD->BOM routes, so flight search works
 *   without any DB seed data.
 * - Missing origin/destination -> 400 via ResponseStatusException (Spring default
 *   error body, no ApiResponse envelope) — assert status only.
 */
class FlightSearchTests extends BaseIntegrationTest {

    static final String DEPART = LocalDate.now().plusDays(14).format(DateTimeFormatter.ISO_DATE);
    static final String RETURN = LocalDate.now().plusDays(16).format(DateTimeFormatter.ISO_DATE);

    @Test
    void oneWaySearchReturnsFlights() throws Exception {
        JsonNode json = parse(get(
                "/api/flights/search?origin=DEL&destination=BOM&date=" + DEPART
                        + "&tripType=ONE_WAY&passengers=1&cabin=ECONOMY", null));
        assertEquals(200, lastStatus, "Flight search must return 200: " + json);
        assertSuccessEnvelope(json);
        JsonNode outbound = json.path("data").path("outbound");
        assertTrue(outbound.isArray(), "Flight search data.outbound must be an array: " + json);
        assertTrue(outbound.size() > 0,
                "Flight search DEL->BOM must return mock flights (6E 2341 / AI 863): " + json);

        JsonNode flight = outbound.get(0);
        assertTrue(flight.hasNonNull("flightNumber"), "Flight must have flightNumber: " + flight);
        assertTrue(flight.hasNonNull("airlineName"), "Flight must have airlineName: " + flight);
        assertEquals("DEL", flight.path("originCode").asText(), "originCode must be DEL: " + flight);
        assertEquals("BOM", flight.path("destinationCode").asText(),
                "destinationCode must be BOM: " + flight);
        assertTrue(flight.hasNonNull("departure"), "Flight must have departure: " + flight);
        assertTrue(flight.hasNonNull("arrival"), "Flight must have arrival: " + flight);
        assertTrue(flight.hasNonNull("durationMinutes"), "Flight must have durationMinutes: " + flight);
        assertTrue(flight.path("basePrice").asDouble(0) > 0, "Flight must have a basePrice: " + flight);
        assertTrue(flight.path("fares").isArray() && flight.path("fares").size() > 0,
                "Flight must list fare families: " + flight);
        assertTrue(json.path("data").path("demo").asBoolean(false),
                "Mock flight results must be flagged demo=true: " + json);
    }

    @Test
    void roundTripSearchReturnsOutboundAndInbound() throws Exception {
        JsonNode json = parse(get(
                "/api/flights/search?origin=DEL&destination=BOM&date=" + DEPART
                        + "&returnDate=" + RETURN + "&tripType=ROUND_TRIP&passengers=2&cabin=ECONOMY", null));
        assertEquals(200, lastStatus, "Round-trip search must return 200: " + json);
        assertSuccessEnvelope(json);
        assertTrue(json.path("data").path("outbound").isArray()
                        && json.path("data").path("outbound").size() > 0,
                "Round-trip search must return outbound flights: " + json);
        assertTrue(json.path("data").path("inbound").isArray()
                        && json.path("data").path("inbound").size() > 0,
                "Round-trip search must return inbound (BOM->DEL) flights: " + json);
    }

    @Test
    void searchWithMissingParamsReturns400() throws Exception {
        JsonNode json = parse(get("/api/flights/search", null));
        // ResponseStatusException -> Spring default error body (no envelope).
        assertEquals(400, lastStatus, "Flight search without origin/destination must return 400: " + json);
    }

    @Test
    void searchSameOriginAndDestinationReturns400() throws Exception {
        JsonNode json = parse(get(
                "/api/flights/search?origin=DEL&destination=DEL&date=" + DEPART, null));
        assertEquals(400, lastStatus, "Flight search with origin == destination must return 400: " + json);
    }

    @Test
    void searchUnknownRouteReturns200WithEmptyOutbound() throws Exception {
        JsonNode json = parse(get(
                "/api/flights/search?origin=XXX&destination=YYY&date=" + DEPART
                        + "&tripType=ONE_WAY&passengers=1&cabin=ECONOMY", null));
        assertEquals(200, lastStatus, "Unknown route search must return 200 (not 500): " + json);
        assertSuccessEnvelope(json);
        assertTrue(json.path("data").path("outbound").isArray(),
                "Unknown route outbound must be an array: " + json);
        assertEquals(0, json.path("data").path("outbound").size(),
                "Unknown route must return an empty outbound list: " + json);
    }

    @Test
    void airportsListReturnsSeededAirports() throws Exception {
        JsonNode json = parse(get("/api/flights/airports", null));
        assertEquals(200, lastStatus, "Airports list must return 200: " + json);
        assertSuccessEnvelope(json);
        assertTrue(json.path("data").isArray() && json.path("data").size() > 0,
                "Airports list must be non-empty (mock: DEL/BOM/BLR/MAA/HYD/CCU): " + json);
    }

    @Test
    void airportAutocompleteFiltersByQuery() throws Exception {
        JsonNode json = parse(get("/api/flights/airports?q=del", null));
        assertEquals(200, lastStatus, "Airport autocomplete must return 200: " + json);
        assertTrue(json.path("data").isArray() && json.path("data").size() > 0,
                "Autocomplete for 'del' must return DEL: " + json);
        assertEquals("DEL", json.path("data").get(0).path("code").asText(),
                "First autocomplete result for 'del' must be DEL: " + json);
    }

    @Test
    void flightDetailByIdReturnsFlight() throws Exception {
        JsonNode search = parse(get(
                "/api/flights/search?origin=DEL&destination=BOM&date=" + DEPART
                        + "&tripType=ONE_WAY&passengers=1&cabin=ECONOMY", null));
        assertEquals(200, lastStatus, "Setup search failed: " + search);
        long id = search.path("data").path("outbound").get(0).path("id").asLong();

        JsonNode json = parse(get("/api/flights/" + id, null));
        assertEquals(200, lastStatus, "GET /api/flights/{id} must return 200: " + json);
        assertEquals(id, json.path("data").path("id").asLong(), "Flight id must match: " + json);
    }
}
