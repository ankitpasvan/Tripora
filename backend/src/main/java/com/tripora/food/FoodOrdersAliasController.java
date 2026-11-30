package com.tripora.food;

import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Alias for the dashboard's food-orders widget: {@code GET /api/food-orders}
 * returns the current user's food orders, same payload as
 * {@code GET /api/food/orders}. Added during integration because the
 * dashboard calls the shorter path.
 */
@RestController
@RequestMapping("/api/food-orders")
public class FoodOrdersAliasController {

    private final FoodService service;

    public FoodOrdersAliasController(FoodService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> myOrders(Authentication authentication) {
        return ApiResponses.ok(service.myOrders(authentication.getName()));
    }
}
