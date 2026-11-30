package com.tripora.flight.provider;

import com.tripora.flight.dto.FareDto;
import com.tripora.flight.dto.FlightDto;
import com.tripora.flight.dto.FlightSearchRequest;
import com.tripora.flight.entity.FareFamily;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Component;

/**
 * Seeded demo provider for Indian domestic routes. Deterministic: the same
 * schedule is shifted onto whatever travel date is requested, so search
 * always returns results. Fares are derived from the base price with fixed
 * family multipliers. Must stay in sync with V5__flights.sql.
 *
 * <p>Every result carries demo=true / provider=MOCK and bookings made from
 * it get a DEMO-prefixed PNR. This is demo data — never a real ticket.
 */
@Component("mockFlightProvider")
public class MockFlightProvider implements FlightProvider {

    /** Base schedule: id, flightNo, airline, origin, dest, dep HH:mm, duration min, stops, stopInfo, aircraft, basePrice. */
    static final Object[][] SCHEDULE = {
            {1L, "6E 2341", "6E", "DEL", "BOM", "06:00", 130, 0, null, "Airbus A320neo", 3200},
            {2L, "AI 863", "AI", "DEL", "BOM", "07:30", 135, 0, null, "Airbus A321", 3800},
            {3L, "6E 512", "6E", "DEL", "BLR", "08:15", 165, 0, null, "Airbus A320neo", 4200},
            {4L, "AI 403", "AI", "DEL", "BLR", "10:00", 170, 0, null, "Boeing 787-8", 5100},
            {5L, "QP 1321", "QP", "BOM", "MAA", "06:45", 110, 0, null, "Boeing 737 MAX 8", 2900},
            {6L, "6E 789", "6E", "BOM", "MAA", "12:30", 115, 0, null, "Airbus A320neo", 3400},
            {7L, "SG 456", "SG", "DEL", "HYD", "09:00", 125, 0, null, "Boeing 737-800", 3600},
            {8L, "I5 234", "I5", "DEL", "HYD", "17:20", 125, 0, null, "Airbus A320neo", 4100},
            {9L, "6E 901", "6E", "BLR", "CCU", "07:10", 155, 0, null, "Airbus A320neo", 4500},
            {10L, "AI 772", "AI", "BLR", "CCU", "14:00", 160, 0, null, "Airbus A321", 5200},
            {11L, "6E 345", "6E", "DEL", "MAA", "06:30", 170, 1, "via Hyderabad", "Airbus A320neo", 4800},
            {12L, "QP 987", "QP", "HYD", "BOM", "18:00", 95, 0, null, "Boeing 737 MAX 8", 2700},
            // Reverse legs (ids 13-19): every outbound route has a return, so
            // round-trip search always finds an inbound. Each mirrors its
            // outbound leg's aircraft and base price with a return flight
            // number/time. Must stay in sync with V5__flights.sql (ids 13-19)
            // and seed/flights.json.
            {13L, "UK 720", "UK", "BOM", "DEL", "18:40", 130, 0, null, "Airbus A321neo", 5699},
            {14L, "6E 513", "6E", "BLR", "DEL", "12:30", 165, 0, null, "Airbus A320neo", 4200},
            {15L, "AI 511", "AI", "MAA", "BOM", "12:00", 110, 0, null, "Airbus A321", 3400},
            {16L, "SG 457", "SG", "HYD", "DEL", "12:30", 125, 0, null, "Boeing 737-800", 3600},
            {17L, "6E 902", "6E", "CCU", "BLR", "11:00", 155, 0, null, "Airbus A320neo", 4500},
            {18L, "6E 346", "6E", "MAA", "DEL", "11:00", 170, 0, null, "Airbus A320neo", 4800},
            {19L, "QP 988", "QP", "BOM", "HYD", "08:00", 95, 0, null, "Boeing 737 MAX 8", 2700},
    };

    static final String[][] AIRLINE_NAMES = {
            {"6E", "IndiGo"}, {"AI", "Air India"}, {"SG", "SpiceJet"},
            {"QP", "Akasa Air"}, {"I5", "Air India Express"}, {"UK", "Vistara"},
    };

    static final String[][] CITY_NAMES = {
            {"DEL", "New Delhi"}, {"BOM", "Mumbai"}, {"BLR", "Bengaluru"},
            {"MAA", "Chennai"}, {"HYD", "Hyderabad"}, {"CCU", "Kolkata"},
    };

    @Override
    public String getName() {
        return "MOCK";
    }

    @Override
    public boolean isDemo() {
        return true;
    }

    @Override
    public List<FlightDto> search(FlightSearchRequest request) {
        List<FlightDto> out = new ArrayList<>();
        if (request.getOrigin() == null || request.getDestination() == null || request.getDate() == null) {
            return out;
        }
        String origin = request.getOrigin().trim().toUpperCase();
        String destination = request.getDestination().trim().toUpperCase();
        for (Object[] row : SCHEDULE) {
            if (!origin.equals(row[3]) || !destination.equals(row[4])) {
                continue;
            }
            out.add(toFlightDto(row, request.getDate().atTime(parseTime((String) row[5]))));
        }
        return out;
    }

    /** One scheduled flight by id, placed on the given date (or today if null). */
    public FlightDto findById(Long id, java.time.LocalDate date) {
        for (Object[] row : SCHEDULE) {
            if (row[0].equals(id)) {
                java.time.LocalDate d = date != null ? date : java.time.LocalDate.now();
                return toFlightDto(row, d.atTime(parseTime((String) row[5])));
            }
        }
        return null;
    }

    /** All scheduled flights (ids 1..19) for lookup / seeding checks. */
    public List<FlightDto> all() {
        List<FlightDto> out = new ArrayList<>();
        java.time.LocalDate today = java.time.LocalDate.now();
        for (Object[] row : SCHEDULE) {
            out.add(toFlightDto(row, today.atTime(parseTime((String) row[5]))));
        }
        return out;
    }

    private FlightDto toFlightDto(Object[] row, LocalDateTime departure) {
        Long id = (Long) row[0];
        String flightNumber = (String) row[1];
        String airlineCode = (String) row[2];
        String origin = (String) row[3];
        String destination = (String) row[4];
        int duration = (Integer) row[6];
        int stops = (Integer) row[7];
        String stopInfo = (String) row[8];
        String aircraft = (String) row[9];
        BigDecimal basePrice = BigDecimal.valueOf((Integer) row[10]);
        return new FlightDto(
                id, flightNumber, airlineCode, airlineName(airlineCode),
                origin, cityName(origin), destination, cityName(destination),
                departure, departure.plusMinutes(duration), duration, stops, stopInfo,
                aircraft, basePrice, fares(basePrice),
                "MOCK-" + id, "MOCK", true);
    }

    /** Fare families: VALUE = base, CLASSIC = +25%, FLEX = +60%. */
    public static List<FareDto> fares(BigDecimal basePrice) {
        return List.of(
                new FareDto(FareFamily.VALUE, 7, 15,
                        BigDecimal.valueOf(3500), BigDecimal.valueOf(3000),
                        false, false, basePrice),
                new FareDto(FareFamily.CLASSIC, 7, 20,
                        BigDecimal.valueOf(2500), BigDecimal.valueOf(2000),
                        true, false, markup(basePrice, 1.25)),
                new FareDto(FareFamily.FLEX, 7, 25,
                        BigDecimal.valueOf(500), BigDecimal.ZERO,
                        true, true, markup(basePrice, 1.60)));
    }

    private static BigDecimal markup(BigDecimal base, double factor) {
        return base.multiply(BigDecimal.valueOf(factor))
                .setScale(0, RoundingMode.HALF_UP);
    }

    public static String airlineName(String code) {
        for (String[] a : AIRLINE_NAMES) {
            if (a[0].equals(code)) {
                return a[1];
            }
        }
        return code;
    }

    public static String cityName(String code) {
        for (String[] c : CITY_NAMES) {
            if (c[0].equals(code)) {
                return c[1];
            }
        }
        return code;
    }

    private static java.time.LocalTime parseTime(String hhmm) {
        return java.time.LocalTime.parse(hhmm);
    }
}
