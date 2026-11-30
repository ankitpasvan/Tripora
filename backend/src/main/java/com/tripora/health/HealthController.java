package com.tripora.health;

import com.tripora.common.ApiResponse;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public liveness probe (SPEC.md: GET /api/health). Reports only that the
 * app is up — no database or provider state, so it can never mislead. */
@RestController
@RequestMapping("/api/health")
public class HealthController {

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> health() {
        return ResponseEntity.ok(ApiResponse.ok(
                Map.of("status", "UP", "demo", true),
                "Tripora backend is running"));
    }
}
