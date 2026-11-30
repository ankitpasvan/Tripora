package com.tripora.food;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

/**
 * Response-envelope helper owned by the food module so food/complaint
 * controllers do not depend on another worker's not-yet-written common
 * classes. Envelope: {"success":boolean,"message":string,"data":any,"timestamp":string}.
 */
public final class ApiResponses {

    private ApiResponses() {
    }

    public static ResponseEntity<Map<String, Object>> ok(Object data) {
        return ok(data, "OK");
    }

    public static ResponseEntity<Map<String, Object>> ok(Object data, String message) {
        return body(HttpStatus.OK, true, message, data);
    }

    public static ResponseEntity<Map<String, Object>> created(Object data) {
        return body(HttpStatus.CREATED, true, "Created", data);
    }

    public static ResponseEntity<Map<String, Object>> created(Object data, String message) {
        return body(HttpStatus.CREATED, true, message, data);
    }

    public static ResponseEntity<Map<String, Object>> error(HttpStatus status, String message) {
        return body(status, false, message, null);
    }

    private static ResponseEntity<Map<String, Object>> body(
            HttpStatus status, boolean success, String message, Object data) {
        Map<String, Object> envelope = new LinkedHashMap<>();
        envelope.put("success", success);
        envelope.put("message", message);
        envelope.put("data", data);
        envelope.put("timestamp", Instant.now().toString());
        return ResponseEntity.status(status).body(envelope);
    }
}
