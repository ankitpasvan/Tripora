package com.tripora.train.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Create-train-booking request. Max 6 passengers, like IRCTC. */
public record BookingRequest(
        @NotNull(message = "trainId is required")
        Long trainId,

        @NotNull(message = "journeyDate is required")
        @FutureOrPresent(message = "journeyDate must be today or in the future")
        LocalDate journeyDate,

        @NotBlank(message = "travelClass is required")
        String travelClass,

        @NotEmpty(message = "At least one passenger is required")
        @Size(max = 6, message = "At most 6 passengers can be booked together")
        @Valid
        List<PassengerRequest> passengers) {

    /** One traveller on a booking. */
    public record PassengerRequest(
            @NotBlank(message = "Passenger name is required")
            @Size(max = 60, message = "Passenger name must be at most 60 characters")
            String name,

            @NotNull(message = "Passenger age is required")
            @Min(value = 1, message = "Passenger age must be at least 1")
            @Max(value = 120, message = "Passenger age must be at most 120")
            Integer age,

            @NotBlank(message = "Passenger gender is required")
            @Pattern(regexp = "M|F|OTHER", message = "Gender must be M, F or OTHER")
            String gender,

            @Pattern(regexp = "LOWER|MIDDLE|UPPER|SIDE_LOWER|SIDE_UPPER|NO_PREFERENCE",
                    message = "Invalid berth preference")
            String berthPreference,

            @Pattern(regexp = "VEG|NON_VEG|NO_FOOD", message = "Invalid food preference")
            String foodPreference) {
    }
}
