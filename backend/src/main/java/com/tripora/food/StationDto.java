package com.tripora.food;

/** A station on the demo route where food delivery is (in demo) offered. */
public record StationDto(
        String stationCode,
        String stationName,
        /** Minutes after departure from the origin station. */
        int arrivalAfterMinutes,
        int haltMinutes,
        boolean deliveryAvailable
) {
}
