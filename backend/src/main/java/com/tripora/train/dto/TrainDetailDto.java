package com.tripora.train.dto;

import java.util.List;

/** Full train detail: timetable, route stops and per-class availability. */
public record TrainDetailDto(
        Long trainId,
        String trainNumber,
        String trainName,
        String trainType,
        String sourceCode,
        String sourceName,
        String destinationCode,
        String destinationName,
        String departureTime,
        String arrivalTime,
        int durationMinutes,
        String runningDays,
        boolean pantryAvailable,
        List<TrainStopDto> stops,
        List<AvailabilityDto> classes,
        boolean demo,
        String provider) {
}
