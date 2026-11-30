package com.tripora.flight.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripora.flight.dto.FareDto;
import com.tripora.flight.dto.FlightBookingRequest;
import com.tripora.flight.dto.FlightBookingResponse;
import com.tripora.flight.dto.FlightDto;
import com.tripora.flight.dto.PassengerDto;
import com.tripora.flight.entity.FlightBooking;
import com.tripora.flight.entity.FlightBookingStatus;
import com.tripora.flight.entity.FlightPassenger;
import com.tripora.flight.entity.RefundStatus;
import com.tripora.flight.repository.FlightBookingRepository;
import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Flight booking: idempotent creation, lookup, cancellation/refund and seat
 * selection. All bookings are DEMO bookings (mock or Duffel test data) until
 * a live provider is enabled — the PNR is DEMO-prefixed and no real money
 * moves (paymentStatus DEMO_PAID).
 */
@Service
public class FlightBookingService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String PNR_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final String SEAT_PATTERN = "^\\d{1,2}[A-F]$";

    private final FlightBookingRepository bookingRepository;
    private final FlightService flightService;
    private final ObjectMapper mapper = new ObjectMapper();

    public FlightBookingService(FlightBookingRepository bookingRepository,
                                FlightService flightService) {
        this.bookingRepository = bookingRepository;
        this.flightService = flightService;
    }

    @Transactional
    public FlightBookingResponse create(UUID userId, FlightBookingRequest request, String headerKey) {
        String idempotencyKey = headerKey != null && !headerKey.isBlank()
                ? headerKey.trim()
                : (request.getIdempotencyKey() != null && !request.getIdempotencyKey().isBlank()
                        ? request.getIdempotencyKey().trim()
                        : UUID.randomUUID().toString());

        // Idempotency: a retry with the same key returns the original booking.
        var existing = bookingRepository.findByIdempotencyKeyAndUserId(idempotencyKey, userId);
        if (existing.isPresent()) {
            return toResponse(existing.get());
        }

        validateBookingRequest(request);

        FlightDto flight = flightService.getFlightByIdOnDate(request.getFlightId(), request.getDepartureDate());
        FareDto fare = flight.fares().stream()
                .filter(f -> f.family() == request.getFareFamily())
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Fare family " + request.getFareFamily() + " is not offered on this flight"));

        int pax = request.getPassengers().size();
        BigDecimal fareTotal = fare.price().multiply(BigDecimal.valueOf(pax));
        BigDecimal returnTotal = BigDecimal.ZERO;
        FlightDto returnFlight = null;
        if (request.getReturnFlightId() != null) {
            if (request.getReturnDate() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "returnDate is required when returnFlightId is set");
            }
            returnFlight = flightService.getFlightByIdOnDate(request.getReturnFlightId(), request.getReturnDate());
            FareDto returnFare = returnFlight.fares().stream()
                    .filter(f -> f.family() == request.getFareFamily())
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "Fare family " + request.getFareFamily() + " is not offered on the return flight"));
            returnTotal = returnFare.price().multiply(BigDecimal.valueOf(pax));
        }

        Map<String, Integer> addons = request.getAddons() == null ? Map.of() : request.getAddons();
        BigDecimal addonTotal = BigDecimal.ZERO;
        for (Map.Entry<String, Integer> entry : addons.entrySet()) {
            BigDecimal unit = FlightService.ADDON_PRICES.get(entry.getKey());
            if (unit == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Unknown add-on: " + entry.getKey()
                                + ". Valid: " + FlightService.ADDON_PRICES.keySet());
            }
            if (entry.getValue() == null || entry.getValue() < 0 || entry.getValue() > pax) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Add-on quantity for " + entry.getKey() + " must be 0.." + pax);
            }
            addonTotal = addonTotal.add(unit.multiply(BigDecimal.valueOf(entry.getValue())));
        }

        BigDecimal total = fareTotal.add(returnTotal).add(addonTotal);
        String provider = flightService.getProviderName();

        FlightBooking booking = new FlightBooking();
        booking.setPnr(generatePnr());
        booking.setUserId(userId);
        // Duffel offers have negative demo ids and no flights-table row;
        // the snapshot (flight number, times, airline) is stored instead.
        booking.setFlightId(flight.id() < 0 ? null : flight.id());
        booking.setFlightNumber(flight.flightNumber());
        booking.setAirlineCode(flight.airlineCode());
        booking.setOriginCode(flight.originCode());
        booking.setDestinationCode(flight.destinationCode());
        booking.setDepartureTime(flight.departure());
        booking.setArrivalTime(flight.arrival());
        booking.setFareFamily(request.getFareFamily());
        booking.setCabinClass(request.getCabin());
        booking.setTripType(request.getTripType());
        booking.setReturnFlightId(request.getReturnFlightId());
        booking.setPassengersCount(pax);
        booking.setTotalAmount(total);
        booking.setCurrency("INR");
        booking.setStatus(FlightBookingStatus.CONFIRMED);
        booking.setPaymentStatus("DEMO_PAID");
        booking.setIdempotencyKey(idempotencyKey);
        booking.setProvider(provider);
        booking.setRefundStatus(RefundStatus.NONE);
        try {
            booking.setAddonsJson(addons.isEmpty() ? null : mapper.writeValueAsString(addons));
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not encode add-ons");
        }
        booking.setCreatedAt(LocalDateTime.now());
        booking.setUpdatedAt(LocalDateTime.now());

        for (PassengerDto p : request.getPassengers()) {
            FlightPassenger passenger = new FlightPassenger();
            passenger.setFirstName(p.getFirstName().trim());
            passenger.setLastName(p.getLastName().trim());
            passenger.setAge(p.getAge());
            passenger.setGender(p.getGender());
            passenger.setType(p.getType() == null ? "ADULT" : p.getType().toUpperCase());
            booking.addPassenger(passenger);
        }

        FlightBooking saved = bookingRepository.save(booking);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public Page<FlightBookingResponse> listMine(UUID userId, int page, int size) {
        int safeSize = Math.min(Math.max(size, 1), 50);
        int safePage = Math.max(page, 0);
        return bookingRepository.findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(safePage, safeSize))
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public FlightBookingResponse getByPnr(UUID userId, String pnr) {
        return toResponse(findOwned(userId, pnr));
    }

    /** Admin lookup: any booking by PNR, without the ownership check. */
    @Transactional(readOnly = true)
    public FlightBookingResponse getByPnrForAdmin(String pnr) {
        return toResponse(findByPnr(pnr));
    }

    /**
     * Cancels a confirmed booking. Refund = fare total minus the fare
     * family's per-passenger cancellation fee (add-ons are non-refundable).
     * Demo refund flow: status moves to PROCESSING (real refunds take
     * 3–5 business days once a live payment gateway is connected).
     */
    @Transactional
    public FlightBookingResponse cancel(UUID userId, String pnr) {
        return cancelBooking(findOwned(userId, pnr));
    }

    /** Admin cancel: any booking, same refund rules as the owner's cancel. */
    @Transactional
    public FlightBookingResponse cancelForAdmin(String pnr) {
        return cancelBooking(findByPnr(pnr));
    }

    private FlightBookingResponse cancelBooking(FlightBooking booking) {
        if (booking.getStatus() != FlightBookingStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Only a CONFIRMED booking can be cancelled (current: " + booking.getStatus() + ")");
        }
        int pax = booking.getPassengersCount();
        BigDecimal fareTotal;
        BigDecimal cancelFeePerPax;
        if (booking.getFlightId() != null) {
            FlightDto flight = flightService.getFlightByIdOnDate(
                    booking.getFlightId(), booking.getDepartureTime().toLocalDate());
            FareDto fare = flight.fares().stream()
                    .filter(f -> f.family() == booking.getFareFamily())
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                            "Fare family no longer available for refund calculation"));
            fareTotal = fare.price().multiply(BigDecimal.valueOf(pax));
            cancelFeePerPax = fare.cancelFee();
        } else {
            // Duffel offer booking: no flights-table row. Reconstruct the
            // fare total from the stored total minus stored add-ons, and use
            // the standard per-family cancellation fee.
            cancelFeePerPax = defaultCancelFee(booking.getFareFamily());
            fareTotal = booking.getTotalAmount().subtract(addonTotal(booking));
        }
        BigDecimal cancelFees = cancelFeePerPax.multiply(BigDecimal.valueOf(pax));
        BigDecimal refund = fareTotal.subtract(cancelFees).max(BigDecimal.ZERO);

        booking.setStatus(FlightBookingStatus.CANCELLED);
        booking.setRefundAmount(refund);
        booking.setRefundStatus(RefundStatus.PROCESSING);
        booking.setPaymentStatus("REFUND_PROCESSING");
        booking.setCancelledAt(LocalDateTime.now());
        booking.setUpdatedAt(LocalDateTime.now());
        return toResponse(bookingRepository.save(booking));
    }

    /** Seat selection: one seat per passenger, format e.g. "12A". */
    @Transactional
    public FlightBookingResponse selectSeats(UUID userId, String pnr, List<String> seats) {
        FlightBooking booking = findOwned(userId, pnr);
        if (booking.getStatus() != FlightBookingStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Seats can only be selected on a CONFIRMED booking");
        }
        if (seats == null || seats.isEmpty() || seats.size() > booking.getPassengersCount()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Provide 1.." + booking.getPassengersCount() + " seat(s)");
        }
        for (String seat : seats) {
            if (seat == null || !seat.trim().toUpperCase().matches(SEAT_PATTERN)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Invalid seat '" + seat + "'. Use a row (1-30) and a letter A-F, e.g. 12A");
            }
        }
        booking.setSeatNumbers(String.join(",", seats.stream().map(s -> s.trim().toUpperCase()).toList()));
        for (int i = 0; i < seats.size() && i < booking.getPassengers().size(); i++) {
            booking.getPassengers().get(i).setSeatNumber(seats.get(i).trim().toUpperCase());
        }
        booking.setUpdatedAt(LocalDateTime.now());
        return toResponse(bookingRepository.save(booking));
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private FlightBooking findOwned(UUID userId, String pnr) {
        return bookingRepository.findByPnrAndUserId(pnr.toUpperCase(), userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Flight booking not found: " + pnr));
    }

    private FlightBooking findByPnr(String pnr) {
        return bookingRepository.findByPnr(pnr.toUpperCase())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Flight booking not found: " + pnr));
    }

    private void validateBookingRequest(FlightBookingRequest request) {
        if (request.getFlightId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "flightId is required");
        }
        if (request.getDepartureDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "departureDate is required");
        }
        if (request.getDepartureDate().isBefore(java.time.LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "departureDate cannot be in the past");
        }
        if (request.getPassengers() == null || request.getPassengers().isEmpty()
                || request.getPassengers().size() > 9) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "passengers must be between 1 and 9");
        }
        for (PassengerDto p : request.getPassengers()) {
            if (p.getFirstName() == null || p.getFirstName().isBlank()
                    || p.getLastName() == null || p.getLastName().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Every passenger needs a first and last name");
            }
            if (p.getAge() < 0 || p.getAge() > 120) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Passenger age must be 0..120");
            }
            if (p.getGender() == null || p.getGender().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Every passenger needs a gender");
            }
        }
        if (request.getFareFamily() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "fareFamily is required");
        }
    }

    /** Standard per-passenger cancellation fee per fare family (mock/Duffel). */
    private BigDecimal defaultCancelFee(com.tripora.flight.entity.FareFamily family) {
        return switch (family) {
            case CLASSIC -> BigDecimal.valueOf(2500);
            case FLEX -> BigDecimal.valueOf(500);
            default -> BigDecimal.valueOf(3500);
        };
    }

    /** Add-on total (INR) encoded on a stored booking, or zero. */
    private BigDecimal addonTotal(FlightBooking booking) {
        if (booking.getAddonsJson() == null || booking.getAddonsJson().isBlank()) {
            return BigDecimal.ZERO;
        }
        try {
            Map<String, Integer> addons = mapper.readValue(booking.getAddonsJson(),
                    new TypeReference<Map<String, Integer>>() {
                    });
            BigDecimal total = BigDecimal.ZERO;
            for (Map.Entry<String, Integer> entry : addons.entrySet()) {
                BigDecimal unit = FlightService.ADDON_PRICES.get(entry.getKey());
                if (unit != null && entry.getValue() != null) {
                    total = total.add(unit.multiply(BigDecimal.valueOf(entry.getValue())));
                }
            }
            return total;
        } catch (Exception e) {
            return BigDecimal.ZERO;
        }
    }

    /** DEMO-prefixed PNR, e.g. DEMO7XK2P9. Never a real airline PNR. */
    private String generatePnr() {
        for (int attempt = 0; attempt < 5; attempt++) {
            StringBuilder sb = new StringBuilder("DEMO");
            for (int i = 0; i < 6; i++) {
                sb.append(PNR_ALPHABET.charAt(RANDOM.nextInt(PNR_ALPHABET.length())));
            }
            String pnr = sb.toString();
            if (bookingRepository.findByPnr(pnr).isEmpty()) {
                return pnr;
            }
        }
        return "DEMO" + UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
    }

    public FlightBookingResponse toResponse(FlightBooking booking) {
        List<PassengerDto> passengers = booking.getPassengers().stream()
                .map(p -> new PassengerDto(p.getFirstName(), p.getLastName(), p.getAge(),
                        p.getGender(), p.getType(), p.getSeatNumber()))
                .toList();
        Map<String, Integer> addons = new HashMap<>();
        if (booking.getAddonsJson() != null && !booking.getAddonsJson().isBlank()) {
            try {
                addons = mapper.readValue(booking.getAddonsJson(),
                        new TypeReference<Map<String, Integer>>() {
                        });
            } catch (Exception ignored) {
                // leave addons empty rather than failing the response
            }
        }
        boolean demo = !"DUFFEL_LIVE".equals(booking.getProvider());
        return new FlightBookingResponse(
                booking.getPnr(), booking.getFlightNumber(), booking.getAirlineCode(),
                booking.getOriginCode(), booking.getDestinationCode(),
                booking.getDepartureTime(), booking.getArrivalTime(),
                booking.getFareFamily(), booking.getCabinClass(), booking.getTripType(),
                booking.getReturnFlightId(), passengers, addons, booking.getSeatNumbers(),
                booking.getTotalAmount(), booking.getCurrency(),
                booking.getStatus(), booking.getPaymentStatus(),
                booking.getRefundAmount(), booking.getRefundStatus(),
                booking.getProvider(), demo, booking.getCreatedAt());
    }
}
