package com.tripora.flight.service;

import com.tripora.flight.dto.CheckinResponse;
import com.tripora.flight.dto.FlightDto;
import com.tripora.flight.dto.FlightStatusResponse;
import com.tripora.flight.entity.FlightBooking;
import com.tripora.flight.entity.FlightStatus;
import com.tripora.flight.repository.FlightBookingRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Flight status + web check-in help. All data is DEMO data: status, delay,
 * terminal, gate and baggage belt are derived deterministically from the
 * flight id and the current date (same flight → same status all day), so
 * the UI is stable and nothing is presented as a live position.
 */
@Service
public class FlightStatusService {

    private static final Map<String, String> CHECKIN_URLS = Map.of(
            "6E", "https://www.goindigo.in/check-in",
            "AI", "https://www.airindia.com/in/en/manage/check-in.html",
            "SG", "https://www.spicejet.com/web-check-in",
            "QP", "https://www.akasaair.com/check-in",
            "I5", "https://www.airindiaexpress.com/check-in");

    private final FlightService flightService;
    private final FlightBookingRepository bookingRepository;

    public FlightStatusService(FlightService flightService,
                               FlightBookingRepository bookingRepository) {
        this.flightService = flightService;
        this.bookingRepository = bookingRepository;
    }

    public FlightStatusResponse getStatus(Long flightId) {
        FlightDto flight = flightService.getFlightById(flightId);
        int hash = Math.abs(Objects.hash(flightId, LocalDate.now()));
        FlightStatus status;
        int delayMinutes;
        int bucket = hash % 10;
        if (bucket < 7) {
            status = FlightStatus.ON_TIME;
            delayMinutes = 0;
        } else if (bucket < 9) {
            status = FlightStatus.DELAYED;
            delayMinutes = 15 + (hash % 75);
        } else {
            status = FlightStatus.BOARDING;
            delayMinutes = 0;
        }
        LocalDateTime estimatedDeparture = flight.departure().plusMinutes(delayMinutes);
        LocalDateTime estimatedArrival = flight.arrival().plusMinutes(delayMinutes);
        return new FlightStatusResponse(
                flight.id(), flight.flightNumber(), flight.airlineCode(),
                flight.originCode(), flight.destinationCode(),
                flight.departure(), estimatedDeparture,
                flight.arrival(), estimatedArrival,
                status, delayMinutes,
                "T" + (1 + (hash % 3)),
                "G" + (10 + (hash % 40)),
                "B" + (1 + (hash % 8)),
                flight.provider(), flight.demo());
    }

    /**
     * Web check-in window: opens 48h before departure, closes 1h before.
     * The boarding pass is "available" only inside that window. The
     * airline's own check-in page is linked — Tripora does not perform
     * check-in on the airline's behalf.
     */
    public CheckinResponse getCheckin(UUID userId, String pnr) {
        FlightBooking booking = bookingRepository.findByPnrAndUserId(pnr.toUpperCase(), userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Flight booking not found: " + pnr));
        LocalDateTime departure = booking.getDepartureTime();
        LocalDateTime opensAt = departure.minusHours(48);
        LocalDateTime closesAt = departure.minusHours(1);
        LocalDateTime now = LocalDateTime.now();
        boolean available = !now.isBefore(opensAt) && now.isBefore(closesAt);
        String note;
        if (now.isBefore(opensAt)) {
            note = "Demo check-in opens 48 hours before departure (" + opensAt + ").";
        } else if (available) {
            note = "Demo check-in is open. Complete check-in on the airline website to get a real boarding pass.";
        } else {
            note = "Demo check-in has closed for this flight (closed 1 hour before departure).";
        }
        return new CheckinResponse(
                booking.getPnr(), booking.getFlightNumber(), booking.getAirlineCode(),
                departure, opensAt, closesAt, available, available,
                CHECKIN_URLS.getOrDefault(booking.getAirlineCode(), null),
                availableSeats(booking.getFlightId()),
                booking.getProvider(), !"DUFFEL_LIVE".equals(booking.getProvider()), note);
    }

    /** Deterministic free-seat list (rows 1-30, A-F) for the seat map. */
    private List<String> availableSeats(Long flightId) {
        List<String> seats = new ArrayList<>();
        int hash = Math.abs(Objects.hash(flightId, LocalDate.now()));
        for (int row = 1; row <= 30 && seats.size() < 40; row++) {
            for (int col = 0; col < 6; col++) {
                if ((row * 7 + col + hash) % 5 == 0) {
                    continue; // occupied in the demo map
                }
                seats.add(row + String.valueOf((char) ('A' + col)));
            }
        }
        return seats;
    }
}
