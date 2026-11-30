package com.tripora;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * TrainSearchTests — Worker 12 (QA).
 * Landed contract (TrainController/TrainService, verified 2026-12-01):
 * - GET /api/trains/search?from&to&date&class= -> 200, data[] of TrainSummaryDto
 *   {trainId, trainNumber, trainName, sourceCode, destinationCode, departureTime,
 *   arrivalTime, durationMinutes, classes[]:{travelClass, status, fare, ...}, demo:true}
 * - GET /api/trains/stations?query= -> 200, data[] of StationDto
 * - GET /api/trains/number/{number} -> 200 / 404; GET /api/trains/{id}/availability?date=
 * - Unknown station codes -> 404 (ResourceNotFoundException); past date -> 400.
 * - Missing required params -> 400 from Spring (no ApiResponse envelope).
 *
 * SEED DEPENDENCY: TrainService reads stations/trains from the DB. SPEC.md
 * requires a SeedService (stations NDLS/BPL/..., trains 12002/12951/12621/
 * 12301/12009/12953) but NO seeder exists in the repo yet. Tests that need
 * seeded data are EXPECTED TO FAIL until the seeder lands; their failure
 * messages name it. Tests that do not need seed data (unknown codes, past
 * date, missing params) must pass now.
 *
 * KNOWN GAP (fixed during QA, 2026-12-01): live tracking landed as
 * {@code TrackingController GET /api/trains/{number}/live?date=} returning
 * {@code LiveStatusDto} (simulated demo position, no stops array). The live
 * tests below assert that shape.
 */
class TrainSearchTests extends BaseIntegrationTest {

    static final String FROM = "NDLS";
    static final String TO = "BPL";
    static final String DATE = LocalDate.now().plusDays(7).format(DateTimeFormatter.ISO_DATE);

    @Test
    void searchReturnsSeededTrainsWithAvailability() throws Exception {
        JsonNode json = parse(get(
                "/api/trains/search?from=" + FROM + "&to=" + TO + "&date=" + DATE, null));
        assertEquals(200, lastStatus, "Train search must return 200: " + json);
        assertSuccessEnvelope(json);
        JsonNode data = json.path("data");
        assertTrue(data.isArray(), "Train search data must be an array: " + json);
        assertTrue(data.size() > 0,
                "Train search NDLS->BPL must return seeded trains — NO SeedService exists yet; "
                        + "seed stations (NDLS/BPL/...) + trains (12002/12951/...) before this can pass: " + json);

        JsonNode train = data.get(0);
        assertTrue(train.hasNonNull("trainId"), "Train must have trainId: " + train);
        assertTrue(train.hasNonNull("trainNumber"), "Train must have trainNumber: " + train);
        assertTrue(train.hasNonNull("trainName"), "Train must have trainName: " + train);
        assertEquals(FROM, train.path("sourceCode").asText(), "sourceCode must be NDLS: " + train);
        assertEquals(TO, train.path("destinationCode").asText(), "destinationCode must be BPL: " + train);
        assertTrue(train.hasNonNull("departureTime"), "Train must have departureTime: " + train);
        assertTrue(train.hasNonNull("arrivalTime"), "Train must have arrivalTime: " + train);
        assertTrue(train.hasNonNull("durationMinutes"), "Train must have durationMinutes: " + train);
        assertTrue(train.path("demo").asBoolean(false),
                "Train search results must be flagged demo=true: " + train);
        JsonNode classes = train.path("classes");
        assertTrue(classes.isArray() && classes.size() > 0,
                "Train must list classes with fare + availability: " + train);
        JsonNode cls = classes.get(0);
        assertTrue(cls.hasNonNull("travelClass"), "Class must have travelClass: " + cls);
        assertTrue(cls.hasNonNull("fare"), "Class must have a fare: " + cls);
        assertTrue(cls.hasNonNull("status"), "Class must have a status (AVL/RAC/WL): " + cls);
        assertTrue("AVL".equals(cls.path("status").asText())
                        || "RAC".equals(cls.path("status").asText())
                        || "WL".equals(cls.path("status").asText()),
                "Class status must be AVL/RAC/WL: " + cls);
    }

    @Test
    void searchWithClassFilterReturnsOnlyThatClass() throws Exception {
        JsonNode json = parse(get(
                "/api/trains/search?from=" + FROM + "&to=" + TO + "&date=" + DATE + "&class=3A", null));
        assertEquals(200, lastStatus, "Class-filtered search must return 200: " + json);
        assertTrue(json.path("data").isArray() && json.path("data").size() > 0,
                "Class-filtered search needs seeded trains (see SeedService note): " + json);
        for (JsonNode train : json.path("data")) {
            for (JsonNode cls : train.path("classes")) {
                assertEquals("3A", cls.path("travelClass").asText(),
                        "With ?class=3A every returned class must be 3A: " + train);
            }
        }
    }

    @Test
    void searchWithMissingParamsReturns400() throws Exception {
        JsonNode json = parse(get("/api/trains/search?from=" + FROM, null));
        // Spring rejects the missing required param with 400 (default error body, no envelope).
        assertEquals(400, lastStatus, "Search without to/date must return 400: " + json);
    }

    @Test
    void searchWithPastDateReturns400() throws Exception {
        String past = LocalDate.now().minusDays(1).format(DateTimeFormatter.ISO_DATE);
        JsonNode json = parse(get(
                "/api/trains/search?from=" + FROM + "&to=" + TO + "&date=" + past, null));
        assertEquals(400, lastStatus, "Search with a past date must return 400: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void searchWithUnknownStationReturns404() throws Exception {
        JsonNode json = parse(get(
                "/api/trains/search?from=XXXX&to=YYYY&date=" + DATE, null));
        assertEquals(404, lastStatus,
                "Search with unknown station codes must return 404 (ResourceNotFoundException): " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void searchSameFromAndToReturns400() throws Exception {
        JsonNode json = parse(get(
                "/api/trains/search?from=" + FROM + "&to=" + FROM + "&date=" + DATE, null));
        assertEquals(400, lastStatus, "Search with from == to must return 400: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void stationsListReturnsSeededStations() throws Exception {
        JsonNode json = parse(get("/api/trains/stations", null));
        assertEquals(200, lastStatus, "Stations list must return 200: " + json);
        assertSuccessEnvelope(json);
        assertTrue(json.path("data").isArray(), "Stations data must be an array: " + json);
        assertTrue(json.path("data").size() > 0,
                "Stations list must be non-empty — NO SeedService exists yet: " + json);
    }

    @Test
    void stationAutocompleteFiltersByQuery() throws Exception {
        JsonNode json = parse(get("/api/trains/stations?query=delhi", null));
        assertEquals(200, lastStatus, "Station autocomplete must return 200: " + json);
        assertTrue(json.path("data").isArray(), "Autocomplete data must be an array: " + json);
        assertTrue(json.path("data").size() > 0,
                "Autocomplete for 'delhi' needs seeded stations (see SeedService note): " + json);
        for (JsonNode s : json.path("data")) {
            String hay = (s.path("code").asText() + " " + s.path("name").asText() + " "
                    + s.path("city").asText()).toLowerCase();
            assertTrue(hay.contains("delhi"), "Autocomplete result must match 'delhi': " + s);
        }
    }

    @Test
    void trainByNumberReturnsSeededTrain() throws Exception {
        JsonNode json = parse(get("/api/trains/number/12002", null));
        assertEquals(200, lastStatus,
                "GET /api/trains/number/12002 must return 200 once seeded (SPEC seed list): " + json);
        assertEquals("12002", json.path("data").path("trainNumber").asText(),
                "Train number must be 12002: " + json);
    }

    @Test
    void trainByUnknownNumberReturns404() throws Exception {
        JsonNode json = parse(get("/api/trains/number/99999", null));
        assertEquals(404, lastStatus, "Unknown train number must return 404: " + json);
        assertErrorEnvelope(json);
    }

    @Test
    void availabilityForFirstSearchResult() throws Exception {
        JsonNode search = parse(get(
                "/api/trains/search?from=" + FROM + "&to=" + TO + "&date=" + DATE, null));
        assertEquals(200, lastStatus, "Setup search failed: " + search);
        assertTrue(search.path("data").size() > 0,
                "Setup search needs seeded trains (see SeedService note): " + search);
        long trainId = search.path("data").get(0).path("trainId").asLong();

        JsonNode json = parse(get("/api/trains/" + trainId + "/availability?date=" + DATE, null));
        assertEquals(200, lastStatus, "Availability must return 200: " + json);
        assertTrue(json.path("data").isArray() && json.path("data").size() > 0,
                "Availability must list classes: " + json);
        assertTrue(json.path("data").get(0).hasNonNull("fare"),
                "Availability entries must carry a fare: " + json);
    }

    @Test
    void liveStatusEndpointReturnsSimulatedStatus() throws Exception {
        // GET /api/trains/{number}/live?date= (TrackingController) — simulated
        // demo position, NOT real GPS. SEED-DEPENDENT: needs seeded train 12002
        // with timetable stops (TrackingService throws otherwise).
        JsonNode json = parse(get("/api/trains/12002/live?date=" + DATE, null));
        assertEquals(200, lastStatus,
                "Live status for seeded train 12002 must return 200 (needs seeded train + stops): " + json);
        assertSuccessEnvelope(json);
        assertEquals("12002", json.path("data").path("trainNumber").asText(),
                "Live status must name the train: " + json);
        assertTrue(json.path("data").hasNonNull("status"),
                "Live status must carry a status (SCHEDULED/RUNNING/ARRIVED): " + json);
        assertTrue(json.path("data").path("demo").asBoolean(false),
                "Live status must be flagged demo=true (simulated, not GPS): " + json);
        assertTrue(json.path("data").has("delayMinutes"),
                "Live status must carry delayMinutes: " + json);
        assertTrue(json.path("data").has("progressPercent"),
                "Live status must carry progressPercent: " + json);
    }

    @Test
    void liveStatusForUnknownTrainReturns404() throws Exception {
        JsonNode json = parse(get("/api/trains/99999/live?date=" + DATE, null));
        assertEquals(404, lastStatus, "Live status for an unknown train must return 404: " + json);
        assertErrorEnvelope(json);
    }
}
