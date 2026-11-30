package com.tripora;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * AuthTests — Worker 12 (QA).
 * Landed contract (AuthController/AuthService, verified 2026-12-01):
 * - POST /api/auth/register {name, email, password} -> 201, data {token, tokenType, user{...}}
 * - POST /api/auth/login {email, password} -> 200, data {token, tokenType, user{...}}
 * - GET /api/users/me -> 200 with token (profile lives under /api/users, NOT
 *   /api/auth/me as SPEC.md says — the frontend calls /api/auth/me and will 404;
 *   see TESTING.md "known divergences").
 * - Duplicate email: AuthService throws BadRequestException -> 400. The QA brief
 *   requires 409; this test asserts 409 and is EXPECTED TO FAIL until the
 *   implementation returns 409 (Conflict) for duplicates.
 * - Unauthenticated access: Spring Security has no AuthenticationEntryPoint, so
 *   the app currently returns 403 instead of 401. Tests assert 401 per the
 *   brief and are EXPECTED TO FAIL until SecurityConfig adds a 401 entry point.
 */
class AuthTests extends BaseIntegrationTest {

    @Test
    void registerReturns201WithTokenAndUser() throws Exception {
        String email = uniqueEmail();
        JsonNode json = registerUser(email, "Test@1234", "Test Traveller");
        assertEquals(201, lastStatus, "Register must return 201: " + json);
        assertSuccessEnvelope(json);
        assertEquals("Bearer", json.path("data").path("tokenType").asText(),
                "tokenType must be Bearer: " + json);
        String token = json.path("data").path("token").asText(null);
        assertTrue(token != null && token.split("\\.").length == 3,
                "Register must return a JWT: " + json);
        assertEquals(email, json.path("data").path("user").path("email").asText(),
                "data.user.email must match: " + json);
        assertEquals("Test Traveller", json.path("data").path("user").path("name").asText());
        assertEquals("USER", json.path("data").path("user").path("role").asText(),
                "New users must have role USER: " + json);
        assertTrue(json.path("data").path("user").hasNonNull("id"),
                "Registered user must have an id: " + json);
        assertFalse(json.toString().toLowerCase().contains("test@1234"),
                "Response must never echo the password: " + json);
    }

    @Test
    void duplicateRegisterReturns409() throws Exception {
        String email = uniqueEmail();
        JsonNode first = registerUser(email, "Test@1234", "First User");
        assertEquals(201, lastStatus, "First registration must succeed: " + first);

        JsonNode dup = registerUser(email, "Test@1234", "Second User");
        assertEquals(409, lastStatus,
                "Duplicate email registration must return 409 (currently returns 400 — "
                        + "AuthService throws BadRequestException; return 409 Conflict instead): " + dup);
        assertErrorEnvelope(dup);
    }

    @Test
    void loginReturns200WithJwt() throws Exception {
        String email = uniqueEmail();
        JsonNode reg = registerUser(email, "Test@1234", "Login User");
        assertEquals(201, lastStatus, "Setup registration failed: " + reg);

        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "email", email, "password", "Test@1234"));
        JsonNode json = parse(mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn());
        assertEquals(200, lastStatus, "Login must return 200: " + json);
        assertSuccessEnvelope(json);
        String token = json.path("data").path("token").asText(null);
        assertTrue(token != null && !token.isBlank(), "Login must return a token: " + json);
        assertEquals(3, token.split("\\.").length, "Token must be a JWT (header.payload.signature)");
        assertEquals(email, json.path("data").path("user").path("email").asText(),
                "Login user email must match: " + json);
    }

    @Test
    void loginWithWrongPasswordReturns401() throws Exception {
        String email = uniqueEmail();
        JsonNode reg = registerUser(email, "Test@1234", "Wrong Pass User");
        assertEquals(201, lastStatus, "Setup registration failed: " + reg);

        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "email", email, "password", "Wrong@9999"));
        JsonNode json = parse(mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn());
        assertEquals(401, lastStatus, "Wrong password must return 401: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void loginWithUnknownEmailReturns401() throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "email", "nobody-" + uniqueEmail(), "password", "Test@1234"));
        JsonNode json = parse(mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn());
        assertEquals(401, lastStatus, "Unknown email login must return 401: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void registerWithInvalidPayloadReturns400() throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "name", "No Password", "email", uniqueEmail()));
        JsonNode json = parse(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn());
        assertEquals(400, lastStatus, "Registration without password must return 400: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void registerWithInvalidEmailReturns400() throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "name", "Bad Email", "email", "not-an-email", "password", "Test@1234"));
        JsonNode json = parse(mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andReturn());
        assertEquals(400, lastStatus, "Registration with an invalid email must return 400: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void profileRequiresAuthentication() throws Exception {
        JsonNode json = parse(get("/api/users/me", null));
        assertEquals(401, lastStatus,
                "GET /api/users/me without token must return 401 (currently 403 — "
                        + "SecurityConfig has no AuthenticationEntryPoint): " + json);
    }

    @Test
    void profileReturnsCurrentUserWithValidToken() throws Exception {
        String token = registerAndLogin();
        JsonNode json = parse(get("/api/users/me", token));
        assertEquals(200, lastStatus, "GET /api/users/me with token must return 200: " + json);
        assertSuccessEnvelope(json);
        assertTrue(json.path("data").path("email").asText().endsWith("@tripora.test"),
                "Profile email must match the logged-in user: " + json);
        assertEquals("USER", json.path("data").path("role").asText(),
                "Profile role must be USER: " + json);
    }
}
