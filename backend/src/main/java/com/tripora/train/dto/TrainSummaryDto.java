package com.tripora.train.dto;

import java.util.List;

/** One row of a train-search result: train + per-class availability/fare. */
public record TrainSummaryDto(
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
        List<AvailabilityDto> classes,
        boolean demo,
        String provider) {
}
