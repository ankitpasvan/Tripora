package com.tripora;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * Shared base for Tripora API integration tests (Worker 12 — QA &amp; Verification).
 *
 * CONTRACT (verified against the landed code + SPEC.md, 2026-12-01):
 * - Envelope {@code {"success","message","data","timestamp"}} (see
 *   {@code com.tripora.common.ApiResponse}).
 * - Auth is JWT Bearer; {@code AuthResponse = {token, tokenType, user{...}}}.
 * - Roles USER / ADMIN; admin routes under {@code /api/admin/**}.
 * - Train search/booking: {@code /api/trains/**} (public) and
 *   {@code /api/train-bookings/**} (auth). Flight search/booking:
 *   {@code /api/flights/**} (public) and {@code /api/flight-bookings/**} (auth).
 *   NOTE: these paths differ from SPEC.md's {@code /api/bookings/trains} and
 *   {@code /api/bookings/flights} — the landed code + frontend both use
 *   {@code /api/train-bookings} / {@code /api/flight-bookings}; SPEC.md is stale
 *   here and the integrator must reconcile it (see TESTING.md).
 * - Tests run under the "test" profile with H2 + Hibernate create-drop
 *   (see src/test/resources/application-test.properties); Flyway is disabled there.
 * - Train tests depend on seeded stations/trains (SPEC: SeedService, trains
 *   12002/12951/12621/12301/12009/12953). If the seeder has not landed, the
 *   train tests fail by design and the failure message says so.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
public abstract class BaseIntegrationTest {

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    protected String uniqueEmail() {
        return "test-" + UUID.randomUUID().toString().substring(0, 8) + "@tripora.test";
    }

    /** Registers a user via the public API. Returns the parsed envelope. */
    protected JsonNode registerUser(String email, String password, String name) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "name", name,
                "email", email,
                "password", password));
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn();
        return parse(result);
    }

    /** Registers a fresh user and logs in; returns the JWT token. */
    protected String registerAndLogin() throws Exception {
        String email = uniqueEmail();
        String password = "Test@1234";
        JsonNode reg = registerUser(email, password, "Test Traveller");
        assertEquals(201, lastStatus, "Registration should return 201, got: " + reg);
        return login(email, password);
    }

    /** Logs in via the public API; returns the JWT token from data.token. */
    protected String login(String email, String password) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "email", email,
                "password", password));
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn();
        JsonNode json = parse(result);
        assertEquals(200, lastStatus, "Login should return 200, got: " + json);
        assertTrue(json.path("success").asBoolean(), "Login envelope success must be true: " + json);
        String token = json.path("data").path("token").asText(null);
        assertNotNull(token, "Login response data.token must be present: " + json);
        assertFalse(token.isBlank(), "Login token must not be blank");
        assertEquals(3, token.split("\\.").length, "Token must look like a JWT (3 parts): " + token);
        return token;
    }

    /** Last HTTP status seen by parse(); stored so assertions can report it. */
    protected int lastStatus;

    protected JsonNode parse(MvcResult result) throws Exception {
        lastStatus = result.getResponse().getStatus();
        String content = result.getResponse().getContentAsString();
        assertFalse(content.isBlank(), "Response body must not be empty (HTTP " + lastStatus + ")");
        return objectMapper.readTree(content);
    }

    protected void assertSuccessEnvelope(JsonNode json) {
        assertTrue(json.path("success").asBoolean(false),
                "Envelope success must be true: " + json);
        assertTrue(json.hasNonNull("message"), "Envelope must carry a message: " + json);
        assertTrue(json.has("timestamp"), "Envelope must carry a timestamp: " + json);
    }

    protected void assertErrorEnvelope(JsonNode json) {
        assertFalse(json.path("success").asBoolean(true),
                "Error envelope success must be false: " + json);
        assertTrue(json.hasNonNull("message"), "Error envelope must carry a message: " + json);
    }

    protected MvcResult get(String url, String token) throws Exception {
        // Fully qualified: the unqualified name would resolve to this helper itself.
        var req = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(url)
                .contentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req).andReturn();
    }

    protected MvcResult postJson(String url, String token, String body) throws Exception {
        var req = post(url).contentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            req.content(body);
        }
        return mockMvc.perform(req).andReturn();
    }

    @BeforeEach
    void resetLastStatus() {
        lastStatus = 0;
    }
}
