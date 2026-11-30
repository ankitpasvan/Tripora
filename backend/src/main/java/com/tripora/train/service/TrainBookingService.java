package com.tripora.train.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripora.common.BadRequestException;
import com.tripora.common.ResourceNotFoundException;
import org.springframework.security.access.AccessDeniedException;
import com.tripora.rail.TrainProvider;
import com.tripora.train.dto.BookingDto;
import com.tripora.train.dto.BookingRequest;
import com.tripora.train.dto.RefundStatusDto;
import com.tripora.train.dto.TicketDto;
import com.tripora.train.entity.BookingStatus;
import com.tripora.train.entity.Train;
import com.tripora.train.entity.TrainBooking;
import com.tripora.train.entity.TrainClassFare;
import com.tripora.train.entity.TravelClass;
import com.tripora.train.repository.StationRepository;
import com.tripora.train.repository.TrainBookingRepository;
import com.tripora.train.repository.TrainClassFareRepository;
import com.tripora.train.repository.TrainRepository;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Train booking lifecycle:
 * create (PENDING, 15-min hold) → confirm (CONFIRMED) → cancel (CANCELLED
 * + demo refund). A repeat POST with the same {@code Idempotency-Key}
 * returns the original booking instead of creating a duplicate.
 *
 * <p>DEMO RULE: PNRs are {@code DEMO} + 10 digits, refunds are demo records
 * and no real money moves. The service never invents a real berth — the
 * ticket's seat info is a deterministic demo allocation, labelled as such
 * by the {@code demo} flag on every response.</p>
 */
@Service
@Transactional
public class TrainBookingService {

    private final TrainBookingRepository bookingRepository;
    private final TrainRepository trainRepository;
    private final TrainClassFareRepository fareRepository;
    private final StationRepository stationRepository;
    private final TrainProvider trainProvider;
    private final ObjectMapper objectMapper;
    /**
     * Proxied self-reference. Needed so {@link #markCancelled(Long)} runs in
     * its own transaction even when called from another method of this bean
     * (plain {@code this.} calls bypass the transaction proxy).
     */
    private final TrainBookingService self;

    public TrainBookingService(TrainBookingRepository bookingRepository,
                               TrainRepository trainRepository,
                               TrainClassFareRepository fareRepository,
                               StationRepository stationRepository,
                               TrainProvider trainProvider,
                               ObjectMapper objectMapper,
                               @Lazy TrainBookingService self) {
        this.bookingRepository = bookingRepository;
        this.trainRepository = trainRepository;
        this.fareRepository = fareRepository;
        this.stationRepository = stationRepository;
        this.trainProvider = trainProvider;
        this.objectMapper = objectMapper;
        this.self = self;
    }

    /**
     * Marks a booking CANCELLED in its own transaction. This must be a
     * separate transaction: callers often throw afterwards (e.g. an expired
     * hold), and a {@link RuntimeException} would roll the marking back if
     * it shared the caller's transaction.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void markCancelled(Long bookingId) {
        bookingRepository.findById(bookingId).ifPresent(booking -> {
            if (booking.getStatus() != BookingStatus.CANCELLED) {
                booking.setStatus(BookingStatus.CANCELLED);
                bookingRepository.save(booking);
            }
        });
    }

    /** Result of a create call: the booking plus whether it was newly created. */
    public record CreateResult(BookingDto booking, boolean created) {
    }

    /** Create a booking, or return the original when the idempotency key repeats. */
    public CreateResult createBooking(String userEmail, BookingRequest request, String idempotencyKey) {
        if (idempotencyKey == null || idempotencyKey.isBlank()) {
            throw new BadRequestException("Idempotency-Key header is required");
        }
        String key = idempotencyKey.trim();
        var existing = bookingRepository.findByIdempotencyKey(key);
        if (existing.isPresent()) {
            TrainBooking original = expireIfNeeded(existing.get());
            return new CreateResult(toDto(original), false);
        }

        Train train = trainRepository.findById(request.trainId())
                .orElseThrow(() -> new ResourceNotFoundException("Train not found: " + request.trainId()));
        if (!TravelClass.isValid(request.travelClass())) {
            throw new BadRequestException("Invalid travel class: " + request.travelClass());
        }
        TrainClassFare fare = fareRepository
                .findByTrainIdAndTravelClass(train.getId(), request.travelClass().toUpperCase())
                .orElseThrow(() -> new BadRequestException(
                        "Class " + request.travelClass() + " is not available on train " + train.getNumber()));
        if (request.journeyDate().isBefore(LocalDate.now())) {
            throw new BadRequestException("Journey date must be today or in the future");
        }
        if (request.journeyDate().isAfter(LocalDate.now().plusDays(120))) {
            throw new BadRequestException("Bookings open at most 120 days in advance (demo window)");
        }
        String day = request.journeyDate().getDayOfWeek().name().substring(0, 3);
        if (!train.runsOn(day)) {
            throw new BadRequestException(
                    "Train " + train.getNumber() + " does not run on " + day);
        }

        BigDecimal totalFare = fare.getFare()
                .multiply(BigDecimal.valueOf(request.passengers().size()));
        String pnr = generatePnr();
        Instant holdExpiresAt = Instant.now().plus(Duration.ofMinutes(TrainBooking.HOLD_MINUTES));

        TrainBooking booking = new TrainBooking(
                pnr, userEmail, train, request.journeyDate(),
                request.travelClass().toUpperCase(), request.passengers().size(),
                toJson(request.passengers()), totalFare, key, holdExpiresAt);
        bookingRepository.save(booking);
        return new CreateResult(toDto(booking), true);
    }

    /** Confirm a PENDING booking while its 15-minute hold is alive. */
    public BookingDto confirmBooking(String pnr, String userEmail) {
        TrainBooking booking = requireOwnedBooking(pnr, userEmail);
        if (booking.getStatus() == BookingStatus.CONFIRMED) {
            return toDto(booking); // idempotent
        }
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BadRequestException("Booking " + pnr + " is already cancelled");
        }
        if (booking.isHoldExpired()) {
            // Commit the cancellation first: the exception below would
            // roll back this transaction and un-cancel the booking.
            self.markCancelled(booking.getId());
            throw new BadRequestException(
                    "The 15-minute hold for booking " + pnr + " has expired. Please book again.");
        }
        booking.setStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(booking);
        return toDto(booking);
    }

    /** Cancel a booking and record a demo refund (policy below). */
    public BookingDto cancelBooking(String pnr, String userEmail) {
        return cancelInternal(requireOwnedBooking(pnr, userEmail));
    }

    /** Admin lookup: any booking by PNR, without the ownership check. */
    @Transactional(readOnly = true)
    public BookingDto getBookingForAdmin(String pnr) {
        return toDto(expireIfNeeded(requireBooking(pnr)));
    }

    /** Admin cancel: any booking, same refund policy as the owner's cancel. */
    public BookingDto cancelBookingForAdmin(String pnr) {
        return cancelInternal(requireBooking(pnr));
    }

    private BookingDto cancelInternal(TrainBooking booking) {
        if (booking.getStatus() == BookingStatus.CANCELLED) {
            return toDto(booking); // idempotent
        }
        BigDecimal refund = refundFor(booking);
        booking.setStatus(BookingStatus.CANCELLED);
        booking.setRefundAmount(refund);
        booking.setRefundStatus(refund.compareTo(BigDecimal.ZERO) > 0 ? "INITIATED" : "NONE");
        bookingRepository.save(booking);
        return toDto(booking);
    }

    @Transactional(readOnly = true)
    public BookingDto getBooking(String pnr, String userEmail) {
        return toDto(expireIfNeeded(requireOwnedBooking(pnr, userEmail)));
    }

    @Transactional(readOnly = true)
    public List<BookingDto> listBookings(String userEmail) {
        return bookingRepository.findByUserEmailOrderByCreatedAtDesc(userEmail).stream()
                .map(this::expireIfNeeded)
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public RefundStatusDto getRefundStatus(String pnr, String userEmail) {
        TrainBooking booking = expireIfNeeded(requireOwnedBooking(pnr, userEmail));
        String timeline;
        if (booking.getStatus() != BookingStatus.CANCELLED) {
            timeline = "No refund — booking is " + booking.getStatus()
                    + ". Cancel the booking to initiate a refund (demo).";
        } else if ("INITIATED".equals(booking.getRefundStatus())) {
            timeline = "Demo refund of ₹" + booking.getRefundAmount()
                    + " initiated. In a live integration this would reach the source "
                    + "account in 3–5 working days. No real money moves in demo mode.";
        } else {
            timeline = "No refund applicable for this booking (demo).";
        }
        return new RefundStatusDto(
                booking.getPnr(), booking.getStatus().name(),
                booking.getRefundAmount(), booking.getRefundStatus(), timeline, true);
    }

    @Transactional(readOnly = true)
    public TicketDto getTicket(String pnr, String userEmail) {
        TrainBooking booking = expireIfNeeded(requireOwnedBooking(pnr, userEmail));
        Train train = booking.getTrain();
        List<BookingRequest.PassengerRequest> passengers = parsePassengers(booking.getPassengersJson());
        List<TicketDto.TicketPassenger> ticketPassengers = new ArrayList<>();
        for (int i = 0; i < passengers.size(); i++) {
            var passenger = passengers.get(i);
            ticketPassengers.add(new TicketDto.TicketPassenger(
                    passenger.name(), passenger.age(), passenger.gender(),
                    demoSeatInfo(booking, i)));
        }
        String sourceName = stationRepository.findByCode(train.getSourceCode())
                .map(s -> s.getName()).orElse(train.getSourceCode());
        String destinationName = stationRepository.findByCode(train.getDestinationCode())
                .map(s -> s.getName()).orElse(train.getDestinationCode());
        return new TicketDto(
                booking.getPnr(), train.getNumber(), train.getName(),
                train.getSourceCode(), sourceName,
                train.getDestinationCode(), destinationName,
                booking.getJourneyDate(),
                train.getDepartureTime().toString(), train.getArrivalTime().toString(),
                booking.getTravelClass(), ticketPassengers, booking.getTotalFare(),
                booking.getStatus().name(), true, trainProvider.providerName(),
                booking.getCreatedAt().toString());
    }

    // ------------------------------------------------------------------
    // Internals
    // ------------------------------------------------------------------

    /**
     * Refund policy (demo): &gt;48h before departure 90%, 12–48h 50%,
     * &lt;12h 25%, after departure 0%. Cancellation charges are the rest.
     */
    private BigDecimal refundFor(TrainBooking booking) {
        LocalDateTime departure = LocalDateTime.of(
                booking.getJourneyDate(), booking.getTrain().getDepartureTime());
        long hoursUntilDeparture = Duration.between(LocalDateTime.now(), departure).toHours();
        BigDecimal rate;
        if (hoursUntilDeparture > 48) {
            rate = new BigDecimal("0.90");
        } else if (hoursUntilDeparture >= 12) {
            rate = new BigDecimal("0.50");
        } else if (hoursUntilDeparture >= 0) {
            rate = new BigDecimal("0.25");
        } else {
            rate = BigDecimal.ZERO;
        }
        return booking.getTotalFare().multiply(rate).setScale(2, RoundingMode.HALF_UP);
    }

    /** Deterministic demo berth allocation — same booking always shows the same seats. */
    private String demoSeatInfo(TrainBooking booking, int passengerIndex) {
        int hash = Math.abs((booking.getPnr() + "|" + passengerIndex).hashCode());
        String coach = switch (booking.getTravelClass()) {
            case "1A" -> "H" + (1 + hash % 2);
            case "2A" -> "A" + (1 + hash % 3);
            case "3A" -> "B" + (1 + hash % 5);
            case "CC", "EC" -> "C" + (1 + hash % 4);
            case "SL" -> "S" + (1 + hash % 6);
            default -> "D" + (1 + hash % 4);
        };
        int seat = 1 + hash % 72;
        String berth = switch (hash % 5) {
            case 0 -> "LB";
            case 1 -> "MB";
            case 2 -> "UB";
            case 3 -> "SL";
            default -> "SU";
        };
        return coach + " / " + seat + " (" + berth + ", demo allocation)";
    }

    private TrainBooking requireOwnedBooking(String pnr, String userEmail) {
        TrainBooking booking = requireBooking(pnr);
        if (!booking.getUserEmail().equalsIgnoreCase(userEmail)) {
            // Authenticated but not the owner: 403, not 401 (a 401 would imply
            // bad/missing credentials). Handled by GlobalExceptionHandler.
            throw new AccessDeniedException("You do not own booking " + pnr);
        }
        return booking;
    }

    private TrainBooking requireBooking(String pnr) {
        return bookingRepository.findByPnr(pnr.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found: " + pnr));
    }

    /** Lazy expiry: a PENDING booking past its hold becomes CANCELLED on read. */
    private TrainBooking expireIfNeeded(TrainBooking booking) {
        if (booking.isHoldExpired()) {
            // Own transaction: read-only callers must not lose the update,
            // and the in-memory copy is updated so the returned DTO is right.
            self.markCancelled(booking.getId());
            booking.setStatus(BookingStatus.CANCELLED);
        }
        return booking;
    }

    private String generatePnr() {
        String pnr;
        do {
            long digits = ThreadLocalRandom.current().nextLong(0, 10_000_000_000L);
            pnr = "DEMO" + String.format("%010d", digits);
        } while (bookingRepository.existsByPnr(pnr));
        return pnr;
    }

    private String toJson(List<BookingRequest.PassengerRequest> passengers) {
        try {
            return objectMapper.writeValueAsString(passengers);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialise passengers", e);
        }
    }

    private List<BookingRequest.PassengerRequest> parsePassengers(String json) {
        try {
            return objectMapper.readValue(json,
                    new TypeReference<List<BookingRequest.PassengerRequest>>() {
                    });
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to read passengers for booking", e);
        }
    }

    private BookingDto toDto(TrainBooking booking) {
        Train train = booking.getTrain();
        return new BookingDto(
                booking.getId(), booking.getPnr(),
                train.getId(), train.getNumber(), train.getName(),
                train.getSourceCode(), train.getDestinationCode(),
                booking.getJourneyDate(), booking.getTravelClass(),
                booking.getPassengerCount(), parsePassengers(booking.getPassengersJson()),
                booking.getTotalFare(), booking.getStatus().name(),
                booking.getHoldExpiresAt() != null ? booking.getHoldExpiresAt().toString() : null,
                booking.getRefundStatus(), booking.getRefundAmount(),
                true, trainProvider.providerName(),
                booking.getCreatedAt() != null ? booking.getCreatedAt().toString() : null);
    }
}
