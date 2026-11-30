package com.tripora.flight.service;

import com.tripora.flight.dto.AirportDto;
import com.tripora.flight.dto.FareDto;
import com.tripora.flight.dto.FlightDto;
import com.tripora.flight.dto.FlightSearchRequest;
import com.tripora.flight.dto.FlightSearchResponse;
import com.tripora.flight.dto.MultiCitySearchRequest;
import com.tripora.flight.entity.Flight;
import com.tripora.flight.provider.DuffelProvider;
import com.tripora.flight.provider.FlightProvider;
import com.tripora.flight.provider.FlightProviderFactory;
import com.tripora.flight.provider.MockFlightProvider;
import com.tripora.flight.repository.AirportRepository;
import com.tripora.flight.repository.FlightFareRepository;
import com.tripora.flight.repository.FlightRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Flight search + lookup. Search is served by the active {@link FlightProvider}
 * (mock by default, Duffel when a key is configured); if the provider fails,
 * search falls back to the mock so the page still works and the response
 * says so.
 */
@Service
public class FlightService {

    /** Add-on catalogue (INR, per unit). */
    public static final Map<String, BigDecimal> ADDON_PRICES = Map.of(
            "EXTRA_BAGGAGE", BigDecimal.valueOf(999),
            "MEAL", BigDecimal.valueOf(299),
            "PRIORITY_CHECKIN", BigDecimal.valueOf(199),
            "TRAVEL_INSURANCE", BigDecimal.valueOf(499),
            "SEAT_SELECTION", BigDecimal.valueOf(299));

    private final FlightProviderFactory providerFactory;
    private final MockFlightProvider mockProvider;
    private final FlightRepository flightRepository;
    private final FlightFareRepository fareRepository;
    private final AirportRepository airportRepository;

    public FlightService(FlightProviderFactory providerFactory,
                         MockFlightProvider mockProvider,
                         FlightRepository flightRepository,
                         FlightFareRepository fareRepository,
                         AirportRepository airportRepository) {
        this.providerFactory = providerFactory;
        this.mockProvider = mockProvider;
        this.flightRepository = flightRepository;
        this.fareRepository = fareRepository;
        this.airportRepository = airportRepository;
    }

    public String getProviderName() {
        return providerFactory.getProvider().getName();
    }

    public FlightSearchResponse search(FlightSearchRequest request) {
        validateSearch(request);
        FlightProvider provider = providerFactory.getProvider();
        List<FlightDto> outbound;
        String message = null;
        try {
            outbound = provider.search(request);
        } catch (ResponseStatusException e) {
            outbound = mockProvider.search(request);
            provider = mockProvider;
            message = "Live provider unavailable (" + e.getReason() + "); showing demo results.";
        }
        outbound = applyFilters(outbound, request);
        outbound = applySort(outbound, request.getSort(), request.getOrder());

        List<FlightDto> inbound = null;
        if (request.getTripType() != null
                && request.getTripType().name().equals("ROUND_TRIP")
                && request.getReturnDate() != null) {
            FlightSearchRequest back = new FlightSearchRequest();
            back.setOrigin(request.getDestination());
            back.setDestination(request.getOrigin());
            back.setDate(request.getReturnDate());
            back.setTripType(request.getTripType());
            back.setPassengers(request.getPassengers());
            back.setCabin(request.getCabin());
            back.setSort(request.getSort());
            back.setOrder(request.getOrder());
            back.setMaxStops(request.getMaxStops());
            back.setMaxPrice(request.getMaxPrice());
            back.setAirlines(request.getAirlines());
            back.setDirectOnly(request.isDirectOnly());
            try {
                inbound = applySort(applyFilters(provider.search(back), back),
                        back.getSort(), back.getOrder());
            } catch (ResponseStatusException e) {
                inbound = applySort(applyFilters(mockProvider.search(back), back),
                        back.getSort(), back.getOrder());
            }
        }

        boolean demo = provider.isDemo();
        if (message == null) {
            message = demo
                    ? "Demo results — fares are indicative only, not a real ticket."
                    : "Live results from " + provider.getName() + ".";
        }
        return new FlightSearchResponse(outbound, inbound, provider.getName(), demo, message);
    }

    /** Multi-city: one independent search per leg. */
    public List<FlightSearchResponse> searchMultiCity(MultiCitySearchRequest request) {
        if (request.getLegs() == null || request.getLegs().isEmpty() || request.getLegs().size() > 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Multi-city search needs 1 to 6 legs");
        }
        List<FlightSearchResponse> out = new ArrayList<>();
        for (MultiCitySearchRequest.Leg leg : request.getLegs()) {
            FlightSearchRequest single = new FlightSearchRequest();
            single.setOrigin(leg.getOrigin());
            single.setDestination(leg.getDestination());
            single.setDate(leg.getDate());
            single.setPassengers(request.getPassengers());
            single.setSort(request.getSort());
            single.setOrder(request.getOrder());
            single.setMaxStops(request.getMaxStops());
            single.setAirlines(request.getAirlines());
            if (request.getCabin() != null) {
                try {
                    single.setCabin(com.tripora.flight.entity.CabinClass.valueOf(request.getCabin()));
                } catch (IllegalArgumentException ignored) {
                    // keep default ECONOMY
                }
            }
            out.add(search(single));
        }
        return out;
    }

    /** Flight by id for a given travel date (mock schedule shifted onto the date). */
    public FlightDto getFlightByIdOnDate(Long id, LocalDate date) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "flightId is required");
        }
        FlightDto fromMock = mockProvider.findById(id, date);
        if (fromMock != null) {
            return fromMock;
        }
        // A Duffel offer from a recent search (negative demo id) lives only
        // in the provider's in-memory cache, not in the flights table.
        FlightDto fromDuffel = DuffelProvider.findCached(id);
        if (fromDuffel != null) {
            return fromDuffel;
        }
        return flightRepository.findById(id)
                .map(f -> toDto(f, date))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Flight not found: " + id));
    }

    /** Flight detail by id (today's schedule for mock ids, DB otherwise). */
    public FlightDto getFlightById(Long id) {
        return getFlightByIdOnDate(id, LocalDate.now());
    }

    /** Fare families for a flight: DB rows if seeded, otherwise derived. */
    public List<FareDto> getFares(Long flightId) {
        List<FareDto> fromDb = fareRepository.findByFlightIdOrderByPriceAsc(flightId).stream()
                .map(f -> new FareDto(f.getFamily(), f.getCabinBagKg(), f.getCheckinBagKg(),
                        f.getCancelFee(), f.getChangeFee(),
                        f.isSeatIncluded(), f.isMealIncluded(), f.getPrice()))
                .toList();
        if (!fromDb.isEmpty()) {
            return fromDb;
        }
        FlightDto flight = getFlightById(flightId);
        return flight.fares();
    }

    /** Airport autocomplete (DB first, static fallback when the DB is empty). */
    public List<AirportDto> searchAirports(String query) {
        String q = query == null ? "" : query.trim();
        List<AirportDto> fromDb = airportRepository
                .findByCityContainingIgnoreCaseOrNameContainingIgnoreCaseOrCodeContainingIgnoreCase(q, q, q)
                .stream()
                .map(a -> new AirportDto(a.getCode(), a.getCity(), a.getName(), a.getState(), a.getCountry()))
                .toList();
        if (!fromDb.isEmpty()) {
            return fromDb;
        }
        return staticAirports().stream()
                .filter(a -> q.isEmpty()
                        || a.code().toLowerCase().contains(q.toLowerCase())
                        || a.city().toLowerCase().contains(q.toLowerCase())
                        || a.name().toLowerCase().contains(q.toLowerCase()))
                .toList();
    }

    public List<AirportDto> listAirports() {
        return searchAirports("");
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private void validateSearch(FlightSearchRequest request) {
        if (request.getOrigin() == null || request.getOrigin().isBlank()
                || request.getDestination() == null || request.getDestination().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "origin and destination airport codes are required");
        }
        if (request.getOrigin().equalsIgnoreCase(request.getDestination())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "origin and destination must be different");
        }
        if (request.getDate() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "travel date is required");
        }
        if (request.getDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "travel date cannot be in the past");
        }
        if (request.getPassengers() < 1 || request.getPassengers() > 9) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "passengers must be between 1 and 9");
        }
    }

    public static List<FlightDto> applyFilters(List<FlightDto> flights, FlightSearchRequest request) {
        return flights.stream()
                .filter(f -> request.getMaxStops() == null || f.stops() <= request.getMaxStops())
                .filter(f -> !request.isDirectOnly() || f.stops() == 0)
                .filter(f -> request.getAirlines() == null || request.getAirlines().isEmpty()
                        || request.getAirlines().contains(f.airlineCode()))
                .filter(f -> request.getMaxPrice() == null
                        || cheapestFare(f).compareTo(request.getMaxPrice()) <= 0)
                .toList();
    }

    public static List<FlightDto> applySort(List<FlightDto> flights, String sort, String order) {
        String key = sort == null ? "price" : sort.toLowerCase();
        Comparator<FlightDto> comparator = switch (key) {
            case "duration" -> Comparator.comparingInt(FlightDto::durationMinutes);
            case "departure" -> Comparator.comparing(FlightDto::departure);
            default -> Comparator.comparing(FlightService::cheapestFare);
        };
        if ("desc".equalsIgnoreCase(order)) {
            comparator = comparator.reversed();
        }
        return flights.stream().sorted(comparator).toList();
    }

    static BigDecimal cheapestFare(FlightDto flight) {
        if (flight.fares() == null || flight.fares().isEmpty()) {
            return flight.basePrice() == null ? BigDecimal.ZERO : flight.basePrice();
        }
        return flight.fares().stream()
                .map(FareDto::price)
                .min(BigDecimal::compareTo)
                .orElse(BigDecimal.ZERO);
    }

    private FlightDto toDto(Flight flight, LocalDate date) {
        LocalDateTime departure = flight.getDepartureTime();
        LocalDateTime arrival = flight.getArrivalTime();
        if (date != null) {
            departure = date.atTime(departure.toLocalTime());
            arrival = departure.plusMinutes(flight.getDurationMinutes());
        }
        return new FlightDto(
                flight.getId(), flight.getFlightNumber(), flight.getAirlineCode(),
                MockFlightProvider.airlineName(flight.getAirlineCode()),
                flight.getOriginCode(), MockFlightProvider.cityName(flight.getOriginCode()),
                flight.getDestinationCode(), MockFlightProvider.cityName(flight.getDestinationCode()),
                departure, arrival, flight.getDurationMinutes(), flight.getStops(),
                flight.getStopInfo(), flight.getAircraft(), flight.getBasePrice(),
                MockFlightProvider.fares(flight.getBasePrice()),
                "DB-" + flight.getId(), getProviderName(), true);
    }

    static List<AirportDto> staticAirports() {
        return List.of(
                new AirportDto("DEL", "New Delhi", "Indira Gandhi International Airport", "Delhi", "India"),
                new AirportDto("BOM", "Mumbai", "Chhatrapati Shivaji Maharaj International Airport", "Maharashtra", "India"),
                new AirportDto("BLR", "Bengaluru", "Kempegowda International Airport", "Karnataka", "India"),
                new AirportDto("MAA", "Chennai", "Chennai International Airport", "Tamil Nadu", "India"),
                new AirportDto("HYD", "Hyderabad", "Rajiv Gandhi International Airport", "Telangana", "India"),
                new AirportDto("CCU", "Kolkata", "Netaji Subhas Chandra Bose International Airport", "West Bengal", "India"),
                new AirportDto("AMD", "Ahmedabad", "Sardar Vallabhbhai Patel International Airport", "Gujarat", "India"),
                new AirportDto("PNQ", "Pune", "Pune Airport", "Maharashtra", "India"),
                new AirportDto("GOI", "Goa", "Manohar International Airport", "Goa", "India"),
                new AirportDto("JAI", "Jaipur", "Jaipur International Airport", "Rajasthan", "India"));
    }
}
