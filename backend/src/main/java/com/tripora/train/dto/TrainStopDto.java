package com.tripora.train.dto;

/** One scheduled halt on a train's route. */
public record TrainStopDto(
        String stationCode,
        String stationName,
        int sequenceNumber,
        String arrivalTime,
        String departureTime,
        int haltMinutes,
        int dayOffset,
        int distanceKm) {
}
