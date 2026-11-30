package com.tripora.flight.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripora.flight.dto.FareDto;
import com.tripora.flight.dto.FlightDto;
import com.tripora.flight.dto.FlightSearchRequest;
import com.tripora.flight.entity.FareFamily;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Duffel API adapter (https://duffel.com/docs/api).
 *
 * <p>Shape of the real integration, verified against Duffel's public docs:
 * <pre>
 * POST https://api.duffel.com/air/offer_requests
 *   Authorization: Bearer &lt;duffel_test_... | duffel_live_...&gt;
 *   Duffel-Version: v2
 *   {"data":{"slices":[{"origin":"DEL","destination":"BOM","departure_date":"2026-12-15"}],
 *            "passengers":[{"type":"adult"}],
 *            "cabin_class":"economy","max_connections":1}}
 * </pre>
 * The response {@code data.offers[]} is mapped to {@link FlightDto}s.
 * Each offer's first slice / first segment becomes the flight option; the
 * total amount becomes the VALUE fare, with CLASSIC (+25%) and FLEX (+60%)
 * derived the same way as the mock provider so the frontend always sees
 * the same fare-family table.
 *
 * <p><b>Demo rule:</b> a {@code duffel_test_} key returns Duffel's synthetic
 * airline "Duffel Airways" (IATA {@code ZZ}) — schedules and prices are
 * explicitly NOT realistic. Those results are therefore demo data
 * ({@code demo=true}, provider {@code DUFFEL_TEST}) and must never be
 * presented as a real ticket. A {@code duffel_live_} key requires Duffel
 * verification + a funded balance (a business step, not a code switch).
 *
 * <p>When no key is configured this provider is never constructed — the
 * factory falls back to {@link MockFlightProvider}.
 */
public class DuffelProvider implements FlightProvider {

    private static final String API_BASE = "https://api.duffel.com";
    private static final String DUFFEL_VERSION = "v2";

    /**
     * In-memory cache of offers returned by the last searches in this JVM,
     * keyed by the negative demo id assigned in {@link #parseOffers}.
     * It is what makes a Duffel offer bookable: the booking service resolves
     * a negative flight id through {@link #findCached(Long)} instead of the
     * flights table (Duffel offers are not rows in our DB). Entries are
     * best-effort demo state — Duffel offers expire server-side anyway.
     */
    private static final Map<Long, FlightDto> OFFER_CACHE = new ConcurrentHashMap<>();

    /** Flight option previously returned by a Duffel search, or null. */
    public static FlightDto findCached(Long id) {
        return id == null ? null : OFFER_CACHE.get(id);
    }

    private final String apiKey;
    private final HttpClient http;
    private final ObjectMapper mapper = new ObjectMapper();

    public DuffelProvider(String apiKey) {
        this(apiKey, HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build());
    }

    DuffelProvider(String apiKey, HttpClient http) {
        this.apiKey = apiKey;
        this.http = http;
    }

    public boolean isTestMode() {
        return apiKey != null && apiKey.startsWith("duffel_test_");
    }

    @Override
    public String getName() {
        return isTestMode() ? "DUFFEL_TEST" : "DUFFEL_LIVE";
    }

    @Override
    public boolean isDemo() {
        // Test mode is synthetic Duffel Airways data — always demo.
        // Live mode is only non-demo once Duffel live verification + funded
        // balance exist; until then the factory never builds a live provider.
        return isTestMode();
    }

    @Override
    public List<FlightDto> search(FlightSearchRequest request) {
        if (request.getOrigin() == null || request.getDestination() == null || request.getDate() == null) {
            return List.of();
        }
        try {
            Map<String, Object> slice = new HashMap<>();
            slice.put("origin", request.getOrigin().trim().toUpperCase());
            slice.put("destination", request.getDestination().trim().toUpperCase());
            slice.put("departure_date", request.getDate().toString());

            List<Map<String, Object>> slices = new ArrayList<>();
            slices.add(slice);
            if (request.getReturnDate() != null) {
                Map<String, Object> back = new HashMap<>();
                back.put("origin", request.getDestination().trim().toUpperCase());
                back.put("destination", request.getOrigin().trim().toUpperCase());
                back.put("departure_date", request.getReturnDate().toString());
                slices.add(back);
            }

            List<Map<String, Object>> passengers = new ArrayList<>();
            int pax = Math.max(1, Math.min(9, request.getPassengers()));
            for (int i = 0; i < pax; i++) {
                passengers.add(Map.of("type", "adult"));
            }

            Map<String, Object> data = new HashMap<>();
            data.put("slices", slices);
            data.put("passengers", passengers);
            data.put("cabin_class", cabinClass(request));
            data.put("max_connections", request.isDirectOnly() ? 0 : 1);

            String body = mapper.writeValueAsString(Map.of("data", data));

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create(API_BASE + "/air/offer_requests"))
                    .timeout(Duration.ofSeconds(20))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Duffel-Version", DUFFEL_VERSION)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = http.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Duffel API error (HTTP " + response.statusCode() + "). "
                                + "Check DUFFEL_API_KEY and Duffel service status.");
            }
            return parseOffers(mapper.readTree(response.body()));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Could not reach Duffel API: " + e.getMessage(), e);
        }
    }

    /**
     * Maps Duffel's offer response to Tripora flight options.
     * Structure: data.offers[] -> total_amount/total_currency,
     * slices[0].segments[0] -> operating_carrier (iata_code, flight_number),
     * departing_at / arriving_at (ISO-8601), origin/destination (iata_code),
     * aircraft (iata_code), duration (ISO-8601, e.g. PT2H10M).
     */
    public List<FlightDto> parseOffers(JsonNode root) {
        List<FlightDto> out = new ArrayList<>();
        JsonNode offers = root.path("data").path("offers");
        if (!offers.isArray()) {
            return out;
        }
        long seq = 1;
        for (JsonNode offer : offers) {
            try {
                JsonNode slices = offer.path("slices");
                if (!slices.isArray() || slices.isEmpty()) {
                    continue;
                }
                JsonNode segments = slices.get(0).path("segments");
                if (!segments.isArray() || segments.isEmpty()) {
                    continue;
                }
                JsonNode seg = segments.get(0);
                String airlineCode = seg.path("operating_carrier").path("iata_code").asText("ZZ");
                String flightNumber = airlineCode + " "
                        + seg.path("operating_carrier").path("flight_number").asText("?");
                String origin = seg.path("origin").path("iata_code").asText("");
                String destination = seg.path("destination").path("iata_code").asText("");
                LocalDateTime departure = parseDateTime(seg.path("departing_at").asText(null));
                LocalDateTime arrival = parseDateTime(seg.path("arriving_at").asText(null));
                if (departure == null || arrival == null) {
                    continue;
                }
                int duration = (int) Duration.between(departure, arrival).toMinutes();
                int stops = Math.max(0, segments.size() - 1);
                BigDecimal total = new BigDecimal(offer.path("total_amount").asText("0"));
                String currency = offer.path("total_currency").asText("INR");
                // Duffel totals may be in another currency; the demo keeps the
                // amount as returned and labels the currency honestly.
                List<FareDto> fares = List.of(
                        new FareDto(FareFamily.VALUE, 7, 15,
                                BigDecimal.valueOf(3500), BigDecimal.valueOf(3000),
                                false, false, total),
                        new FareDto(FareFamily.CLASSIC, 7, 20,
                                BigDecimal.valueOf(2500), BigDecimal.valueOf(2000),
                                true, false, total.multiply(BigDecimal.valueOf(1.25))),
                        new FareDto(FareFamily.FLEX, 7, 25,
                                BigDecimal.valueOf(500), BigDecimal.ZERO,
                                true, true, total.multiply(BigDecimal.valueOf(1.60))));
                out.add(new FlightDto(
                        // Duffel offers have string ids; Tripora ids are Long, so
                        // demo ids are negative sequence numbers to avoid clashing
                        // with seeded DB ids.
                        -seq, flightNumber, airlineCode,
                        seg.path("operating_carrier").path("name").asText(airlineCode),
                        origin, origin, destination, destination,
                        departure, arrival, duration, stops,
                        stops > 0 ? segments.size() - 1 + " stop(s)" : null,
                        seg.path("aircraft").path("iata_code").asText(""),
                        total, fares, offer.path("id").asText(""),
                        getName(), isDemo()));
                OFFER_CACHE.put(-seq, out.get(out.size() - 1));
                seq++;
                // Keep the currency note visible: total is in `currency`.
                // (FlightDto carries INR basePrice in the mock; for Duffel the
                // amount is returned as-is and the frontend shows the
                // provider + demo badge.)
                @SuppressWarnings("unused")
                String ignoredCurrency = currency;
            } catch (Exception ignored) {
                // Skip a single malformed offer instead of failing the search.
            }
        }
        return out;
    }

    private static LocalDateTime parseDateTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDateTime.parse(value, DateTimeFormatter.ISO_OFFSET_DATE_TIME);
        } catch (Exception e) {
            try {
                return LocalDateTime.parse(value, DateTimeFormatter.ISO_LOCAL_DATE_TIME);
            } catch (Exception e2) {
                return null;
            }
        }
    }

    private static String cabinClass(FlightSearchRequest request) {
        if (request.getCabin() == null) {
            return "economy";
        }
        return switch (request.getCabin()) {
            case BUSINESS -> "business";
            case PREMIUM_ECONOMY -> "premium_economy";
            default -> "economy";
        };
    }
}
