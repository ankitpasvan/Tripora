package com.tripora.flight.dto;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Standard API envelope used by every flight endpoint:
 * {"success":boolean,"message":string,"data":any,"timestamp":string}
 */
public record ApiResponse<T>(boolean success, String message, T data, String timestamp) {

    private static String now() {
        return LocalDateTime.now().format(DateTimeFormatter.ISO_LOCAL_DATE_TIME);
    }

    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, "OK", data, now());
    }

    public static <T> ApiResponse<T> ok(T data, String message) {
        return new ApiResponse<>(true, message, data, now());
    }

    public static <T> ApiResponse<T> error(String message) {
        return new ApiResponse<>(false, message, null, now());
    }
}
