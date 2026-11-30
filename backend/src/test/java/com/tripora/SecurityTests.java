package com.tripora;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * SecurityTests — Worker 12 (QA).
 * Landed contract (SecurityConfig + @PreAuthorize, verified 2026-12-01):
 * - /api/auth/** permitAll; /api/admin/** requires role ADMIN;
 *   everything else under /api/** requires authentication.
 * - Authenticated USER on an admin route -> 403 (passes now).
 * - Unauthenticated access: NO AuthenticationEntryPoint is configured, so the
 *   app returns 403 instead of 401. Tests assert 401 per the brief and are
 *   EXPECTED TO FAIL until SecurityConfig adds a 401 entry point that returns
 *   the ApiResponse envelope.
 * - Admin positive tests (ADMIN login -> 200 on /api/admin/**) are NOT in this
 *   suite: they need seeded admin credentials (SPEC: admin@tripora.in /
 *   Admin@1234) and NO SeedService exists yet — see TESTING.md.
 */
class SecurityTests extends BaseIntegrationTest {

    @Test
    void adminEndpointAsUserReturns403() throws Exception {
        String userToken = registerAndLogin();
        JsonNode json = parse(get("/api/admin/users", userToken));
        assertEquals(403, lastStatus, "USER role on /api/admin/users must return 403: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void adminEndpointWithoutAuthReturns401() throws Exception {
        JsonNode json = parse(get("/api/admin/users", null));
        assertEquals(401, lastStatus,
                "Unauthenticated /api/admin/users must return 401 (currently 403 — "
                        + "SecurityConfig has no AuthenticationEntryPoint): " + json);
    }

    @Test
    void adminOverviewAsUserReturns403() throws Exception {
        // /api/admin/overview does not exist yet as a backend endpoint, but the
        // security rule still applies first: a USER must get 403, not a 404 leak.
        String userToken = registerAndLogin();
        JsonNode json = parse(get("/api/admin/overview", userToken));
        assertEquals(403, lastStatus,
                "USER role on /api/admin/overview must return 403: " + json);
    }

    @Test
    void trainBookingsListWithoutAuthReturns401() throws Exception {
        JsonNode json = parse(get("/api/train-bookings", null));
        assertEquals(401, lastStatus,
                "Unauthenticated GET /api/train-bookings must return 401 (currently 403 — "
                        + "see class javadoc): " + json);
    }

    @Test
    void dashboardWithoutAuthReturns401() throws Exception {
        // /api/dashboard does not exist yet; use a protected route that does.
        JsonNode json = parse(get("/api/train-bookings", null));
        assertEquals(401, lastStatus,
                "Unauthenticated access to a protected route must return 401 (currently 403): " + json);
    }

    @Test
    void tamperedJwtReturns401() throws Exception {
        String token = registerAndLogin();
        String tampered = token.substring(0, token.length() - 2) + "xx";
        JsonNode json = parse(get("/api/users/me", tampered));
        assertEquals(401, lastStatus,
                "Tampered JWT must return 401 (currently 403 — see class javadoc): " + json);
    }

    @Test
    void garbageBearerTokenReturns401() throws Exception {
        JsonNode json = parse(get("/api/users/me", "not-a-jwt-at-all"));
        assertEquals(401, lastStatus,
                "Garbage Bearer token must return 401 (currently 403 — see class javadoc): " + json);
    }

    @Test
    void userCannotCancelAnotherUsersBooking() throws Exception {
        // User A creates a booking; user B must not be able to cancel it.
        // SEED-DEPENDENT: needs seeded trains (see TrainSearchTests).
        String tokenA = registerAndLogin();
        JsonNode search = parse(get(
                "/api/trains/search?from=NDLS&to=BPL&date="
                        + TrainSearchTests.DATE, null));
        assertEquals(200, lastStatus, "Setup search failed: " + search);
        assertTrue(search.path("data").size() > 0,
                "Setup search needs seeded trains (see SeedService note): " + search);
        JsonNode train = search.path("data").get(0);
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "trainId", train.path("trainId").asLong(),
                "journeyDate", TrainSearchTests.DATE,
                "travelClass", train.path("classes").get(0).path("travelClass").asText(),
                "passengers", java.util.List.of(java.util.Map.of(
                        "name", "User A", "age", 30, "gender", "M"))));
        JsonNode created = parse(mockMvc.perform(post("/api/train-bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", "Bearer " + tokenA)
                        .header("Idempotency-Key", "key-" + java.util.UUID.randomUUID())
                        .content(body))
                .andReturn());
        assertEquals(201, lastStatus, "Setup booking failed: " + created);
        String pnr = created.path("data").path("pnr").asText();

        String tokenB = registerAndLogin();
        JsonNode cancel = parse(mockMvc.perform(post("/api/train-bookings/" + pnr + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", "Bearer " + tokenB))
                .andReturn());
        assertTrue(lastStatus == 403 || lastStatus == 404,
                "Cancelling another user's booking must return 403 (or 404), got "
                        + lastStatus + ": " + cancel);
    }
}
