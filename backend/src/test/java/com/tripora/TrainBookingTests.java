package com.tripora;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * TrainBookingTests — Worker 12 (QA).
 * Landed contract (TrainBookingController/TrainBookingService, verified 2026-12-01):
 * - POST /api/train-bookings {trainId, journeyDate, travelClass,
 *   passengers:[{name, age, gender:"M"|"F"|"OTHER", berthPreference, foodPreference}]}
 *   + required Idempotency-Key header -> 201 (new, PENDING, 15-min hold) with
 *   data {bookingId, pnr ("DEMO"+10 digits), status, holdExpiresAt, totalFare, demo:true}.
 *   Same key replayed -> SAME bookingId/pnr (200/201). Missing key -> 400.
 *   Max 6 passengers; journey within 120 days; train must run that weekday.
 * - GET /api/train-bookings (mine), GET /api/train-bookings/{pnr},
 *   POST /api/train-bookings/{pnr}/confirm -> CONFIRMED,
 *   POST /api/train-bookings/{pnr}/cancel -> CANCELLED + refundStatus INITIATED,
 *   GET /api/train-bookings/{pnr}/refund-status.
 * - NOTE: SPEC.md says /api/bookings/trains and refund "REQUESTED"; the landed
 *   code uses /api/train-bookings and refundStatus "INITIATED" (RefundStatus
 *   enum REQUESTED exists in the refund module but train cancel does not create
 *   a Refund entity). These tests follow the landed code and the divergence is
 *   recorded in TESTING.md for the integrator to reconcile.
 * - SEED DEPENDENCY: bookings need seeded trains (see TrainSearchTests).
 */
class TrainBookingTests extends BaseIntegrationTest {

    static final String DATE = LocalDate.now().plusDays(7).format(DateTimeFormatter.ISO_DATE);

    /** Searches NDLS->BPL and returns [trainId, travelClass] of the first result. */
    private String[] pickTrainAndClass() throws Exception {
        JsonNode search = parse(get(
                "/api/trains/search?from=NDLS&to=BPL&date=" + DATE, null));
        assertEquals(200, lastStatus, "Setup search failed: " + search);
        assertTrue(search.path("data").isArray() && search.path("data").size() > 0,
                "Setup search must return seeded trains — NO SeedService exists yet: " + search);
        JsonNode train = search.path("data").get(0);
        JsonNode cls = train.path("classes").get(0);
        String trainId = train.path("trainId").asText();
        String travelClass = cls.path("travelClass").asText();
        assertTrue(!trainId.isBlank() && !travelClass.isBlank(),
                "Search result must carry trainId + travelClass: " + train);
        return new String[]{trainId, travelClass};
    }

    private JsonNode createBooking(String token, String idempotencyKey,
                                   String trainId, String travelClass) throws Exception {
        String body = objectMapper.writeValueAsString(java.util.Map.of(
                "trainId", Long.parseLong(trainId),
                "journeyDate", DATE,
                "travelClass", travelClass,
                "passengers", java.util.List.of(java.util.Map.of(
                        "name", "Test Traveller", "age", 28, "gender", "M",
                        "berthPreference", "LOWER"))));
        var req = post("/api/train-bookings")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        if (idempotencyKey != null) {
            req.header("Idempotency-Key", idempotencyKey);
        }
        return parse(mockMvc.perform(req).andReturn());
    }

    @Test
    void createBookingReturns201PendingWithDemoPnr() throws Exception {
        String token = registerAndLogin();
        String[] pick = pickTrainAndClass();
        JsonNode json = createBooking(token, "key-" + UUID.randomUUID(), pick[0], pick[1]);
        assertEquals(201, lastStatus, "Train booking must return 201: " + json);
        assertSuccessEnvelope(json);
        assertTrue(json.path("data").hasNonNull("bookingId"), "Booking must have bookingId: " + json);
        String pnr = json.path("data").path("pnr").asText("");
        assertTrue(pnr.startsWith("DEMO") && pnr.length() == 14,
                "PNR must be DEMO-format (DEMO + 10 digits), never a real IRCTC PNR: " + json);
        assertEquals("PENDING", json.path("data").path("status").asText(),
                "New booking must be PENDING (15-min hold): " + json);
        assertTrue(json.path("data").hasNonNull("holdExpiresAt"),
                "New booking must carry holdExpiresAt: " + json);
        assertTrue(json.path("data").path("demo").asBoolean(false),
                "Booking must be flagged demo=true: " + json);
        assertTrue(json.path("data").path("totalFare").asDouble(0) > 0,
                "Booking must have a positive totalFare: " + json);
    }

    @Test
    void sameIdempotencyKeyReturnsSameBookingNoDoubleBooking() throws Exception {
        String token = registerAndLogin();
        String[] pick = pickTrainAndClass();
        String key = "idem-" + UUID.randomUUID();

        JsonNode first = createBooking(token, key, pick[0], pick[1]);
        assertEquals(201, lastStatus, "First booking must return 201: " + first);
        String firstId = first.path("data").path("bookingId").asText();
        String firstPnr = first.path("data").path("pnr").asText();
        assertTrue(!firstId.isBlank() && !firstPnr.isBlank(), "First booking needs id + PNR: " + first);

        JsonNode second = createBooking(token, key, pick[0], pick[1]);
        assertTrue(lastStatus == 201 || lastStatus == 200,
                "Replayed idempotency key must return 200/201, got " + lastStatus + ": " + second);
        assertEquals(firstId, second.path("data").path("bookingId").asText(),
                "Same idempotency key must return the SAME bookingId (no double booking)");
        assertEquals(firstPnr, second.path("data").path("pnr").asText(),
                "Same idempotency key must return the SAME PNR");

        JsonNode list = parse(get("/api/train-bookings", token));
        assertEquals(200, lastStatus, "Booking list must return 200: " + list);
        int occurrences = 0;
        for (JsonNode b : list.path("data")) {
            if (firstPnr.equals(b.path("pnr").asText())) occurrences++;
        }
        assertEquals(1, occurrences, "PNR must appear exactly once in booking history: " + list);
    }

    @Test
    void differentIdempotencyKeysCreateDifferentBookings() throws Exception {
        String token = registerAndLogin();
        String[] pick = pickTrainAndClass();
        JsonNode first = createBooking(token, "key-" + UUID.randomUUID(), pick[0], pick[1]);
        assertEquals(201, lastStatus, "First booking must return 201: " + first);
        JsonNode second = createBooking(token, "key-" + UUID.randomUUID(), pick[0], pick[1]);
        assertEquals(201, lastStatus, "Second booking (new key) must return 201: " + second);
        assertNotEquals(first.path("data").path("pnr").asText(),
                second.path("data").path("pnr").asText(),
                "Different idempotency keys must create different bookings");
    }

    @Test
    void bookingWithoutIdempotencyKeyReturns400() throws Exception {
        String token = registerAndLogin();
        String[] pick = pickTrainAndClass();
        JsonNode json = createBooking(token, null, pick[0], pick[1]);
        assertEquals(400, lastStatus, "Booking without Idempotency-Key must return 400: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void confirmPendingBookingReturnsConfirmed() throws Exception {
        String token = registerAndLogin();
        String[] pick = pickTrainAndClass();
        JsonNode created = createBooking(token, "key-" + UUID.randomUUID(), pick[0], pick[1]);
        assertEquals(201, lastStatus, "Setup booking failed: " + created);
        String pnr = created.path("data").path("pnr").asText();

        JsonNode json = parse(mockMvc.perform(post("/api/train-bookings/" + pnr + "/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", "Bearer " + token))
                .andReturn());
        assertEquals(200, lastStatus, "Confirm must return 200: " + json);
        assertEquals("CONFIRMED", json.path("data").path("status").asText(),
                "Confirmed booking status must be CONFIRMED: " + json);
    }

    @Test
    void getBookingByPnrReturnsBooking() throws Exception {
        String token = registerAndLogin();
        String[] pick = pickTrainAndClass();
        JsonNode created = createBooking(token, "key-" + UUID.randomUUID(), pick[0], pick[1]);
        assertEquals(201, lastStatus, "Setup booking failed: " + created);
        String pnr = created.path("data").path("pnr").asText();

        JsonNode json = parse(get("/api/train-bookings/" + pnr, token));
        assertEquals(200, lastStatus, "GET booking by PNR must return 200: " + json);
        assertEquals(pnr, json.path("data").path("pnr").asText(), "PNR must match: " + json);
    }

    @Test
    void getUnknownPnrReturns404() throws Exception {
        String token = registerAndLogin();
        JsonNode json = parse(get("/api/train-bookings/DEMO0000000000", token));
        assertEquals(404, lastStatus, "Unknown PNR must return 404: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void cancelBookingInitiatesRefund() throws Exception {
        String token = registerAndLogin();
        String[] pick = pickTrainAndClass();
        JsonNode created = createBooking(token, "key-" + UUID.randomUUID(), pick[0], pick[1]);
        assertEquals(201, lastStatus, "Setup booking failed: " + created);
        String pnr = created.path("data").path("pnr").asText();

        JsonNode json = parse(mockMvc.perform(post("/api/train-bookings/" + pnr + "/cancel")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", "Bearer " + token))
                .andReturn());
        assertEquals(200, lastStatus, "Cancel must return 200: " + json);
        assertSuccessEnvelope(json);
        assertEquals("CANCELLED", json.path("data").path("status").asText(),
                "Cancelled booking status must be CANCELLED: " + json);
        // Landed code sets refundStatus INITIATED (brief said REQUESTED — see class javadoc).
        assertEquals("INITIATED", json.path("data").path("refundStatus").asText(),
                "Cancellation must initiate the refund (refundStatus INITIATED): " + json);
        assertTrue(json.path("data").path("refundAmount").asDouble(0) > 0,
                "Cancellation must carry a positive refundAmount: " + json);

        JsonNode refund = parse(get("/api/train-bookings/" + pnr + "/refund-status", token));
        assertEquals(200, lastStatus, "Refund-status must return 200: " + refund);
        assertEquals("CANCELLED", refund.path("data").path("bookingStatus").asText(),
                "Refund-status bookingStatus must be CANCELLED: " + refund);
        assertEquals("INITIATED", refund.path("data").path("refundStatus").asText(),
                "Refund-status must be INITIATED: " + refund);
    }

    @Test
    void bookingWithoutAuthReturns401() throws Exception {
        String[] pick = pickTrainAndClass();
        JsonNode json = createBooking(null, "key-" + UUID.randomUUID(), pick[0], pick[1]);
        assertEquals(401, lastStatus,
                "Unauthenticated booking must return 401 (currently 403 — SecurityConfig "
                        + "has no AuthenticationEntryPoint): " + json);
    }
}
