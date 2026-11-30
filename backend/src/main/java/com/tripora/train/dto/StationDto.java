package com.tripora.train.dto;

import com.tripora.train.entity.Station;

/** Public view of a station (used by search autocomplete). */
public record StationDto(
        String code,
        String name,
        String city,
        String state,
        Double latitude,
        Double longitude) {

    public static StationDto from(Station station) {
        return new StationDto(
                station.getCode(),
                station.getName(),
                station.getCity(),
                station.getState(),
                station.getLatitude(),
                station.getLongitude());
    }
}
