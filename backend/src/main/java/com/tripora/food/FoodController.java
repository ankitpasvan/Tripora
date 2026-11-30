package com.tripora.food;

import jakarta.validation.Valid;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Railway food ordering (DEMO). No real food is ordered or delivered.
 * Flow: PNR → eligible stations → restaurants → menu → order → tracking.
 * The frontend must show a visible "Demo" badge on every food screen.
 */
@RestController
@RequestMapping("/api/food")
public class FoodController {

    private final FoodService service;
    private final FoodProvider provider;

    public FoodController(FoodService service, FoodProvider provider) {
        this.service = service;
        this.provider = provider;
    }

    /** Eligible delivery stations for a (demo) PNR. */
    @GetMapping("/stations")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> eligibleStations(
            @RequestParam("pnr") String pnr) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("demo", true);
        data.put("provider", provider.providerName());
        data.put("partnerConfigured", provider.isPartnerConfigured());
        data.put("pnr", pnr);
        data.put("stations", service.eligibleStations(pnr));
        data.put("note", "Demo data — no real PNR lookup and no real delivery. "
                + "Real food ordering needs an IRCTC-authorised e-catering partner.");
        return ApiResponses.ok(data);
    }

    /** Restaurants delivering at a station. */
    @GetMapping("/restaurants")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> restaurants(
            @RequestParam("station") String station,
            @RequestParam(name = "vegOnly", defaultValue = "false") boolean vegOnly) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("demo", true);
        data.put("station", station.toUpperCase());
        data.put("restaurants", service.restaurantsForStation(station.toUpperCase(), vegOnly));
        return ApiResponses.ok(data);
    }

    /** Menu of one restaurant, with optional veg-only filter. */
    @GetMapping("/restaurants/{id}/menu")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> menu(
            @PathVariable("id") UUID restaurantId,
            @RequestParam(name = "vegOnly", defaultValue = "false") boolean vegOnly) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("demo", true);
        data.put("menu", service.menuForRestaurant(restaurantId, vegOnly));
        return ApiResponses.ok(data);
    }

    /** Place an order from a cart. Send Idempotency-Key to avoid duplicates. */
    @PostMapping("/orders")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> placeOrder(
            Authentication authentication,
            @Valid @RequestBody FoodOrderRequest request,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey) {
        FoodOrderDto created = service.placeOrder(
                authentication.getName(), request, idempotencyKey);
        return ApiResponses.created(created, "Demo food order placed");
    }

    /** Current user's food orders, newest first. */
    @GetMapping("/orders")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> myOrders(Authentication authentication) {
        return ApiResponses.ok(service.myOrders(authentication.getName()));
    }

    /** Order tracking by order number. */
    @GetMapping("/orders/{orderNo}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> trackOrder(
            Authentication authentication,
            @PathVariable("orderNo") String orderNo) {
        return ApiResponses.ok(service.getOrder(authentication.getName(), orderNo));
    }

    /** Cancel a PLACED or PREPARING order. */
    @PostMapping("/orders/{orderNo}/cancel")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> cancelOrder(
            Authentication authentication,
            @PathVariable("orderNo") String orderNo) {
        return ApiResponses.ok(
                service.cancelOrder(authentication.getName(), orderNo),
                "Demo food order cancelled");
    }

    /** Rate a DELIVERED order (1–5). */
    @PostMapping("/orders/{orderNo}/rate")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> rateOrder(
            Authentication authentication,
            @PathVariable("orderNo") String orderNo,
            @Valid @RequestBody RateOrderRequest request) {
        return ApiResponses.ok(
                service.rateOrder(authentication.getName(), orderNo, request),
                "Thanks for rating your demo order");
    }
}
