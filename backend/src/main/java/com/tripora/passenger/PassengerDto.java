package com.tripora.passenger;

import java.time.Instant;
import java.util.UUID;

public record PassengerDto(
        UUID id,
        String fullName,
        int age,
        String gender,
        String berthPreference,
        String idProofType,
        String idProofNumber,
        boolean primary,
        Instant createdAt) {

    public static PassengerDto from(Passenger p) {
        return new PassengerDto(
                p.getId(),
                p.getFullName(),
                p.getAge(),
                p.getGender(),
                p.getBerthPreference(),
                p.getIdProofType(),
                p.getIdProofNumber(),
                p.isPrimary(),
                p.getCreatedAt());
    }
}
