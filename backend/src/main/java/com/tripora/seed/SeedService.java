package com.tripora.seed;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.tripora.flight.entity.Airline;
import com.tripora.flight.entity.FareFamily;
import com.tripora.flight.entity.Flight;
import com.tripora.flight.entity.FlightFare;
import com.tripora.flight.repository.AirlineRepository;
import com.tripora.flight.repository.AirportRepository;
import com.tripora.flight.repository.FlightFareRepository;
import com.tripora.flight.repository.FlightRepository;
import com.tripora.food.MenuItem;
import com.tripora.food.MenuItemRepository;
import com.tripora.food.Restaurant;
import com.tripora.food.RestaurantRepository;
import com.tripora.train.entity.Station;
import com.tripora.train.entity.Train;
import com.tripora.train.entity.TrainClassFare;
import com.tripora.train.entity.TrainStop;
import com.tripora.train.repository.StationRepository;
import com.tripora.train.repository.TrainClassFareRepository;
import com.tripora.train.repository.TrainRepository;
import com.tripora.train.repository.TrainStopRepository;
import com.tripora.user.Role;
import com.tripora.user.User;
import com.tripora.user.UserRepository;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds demo reference data from {@code classpath:seed/*.json} on startup.
 *
 * <p>Tests run on H2 with {@code ddl-auto=create-drop} and Flyway OFF, so the
 * Flyway migrations never run there — without this seeder the train/flight/
 * food lookups find empty tables. In production (Flyway ON) the migrations
 * already seed the same data, so every domain is guarded by an emptiness
 * check: a domain is seeded ONLY when its table is empty, and it is never
 * seeded on top of Flyway data.</p>
 *
 * <p>Demo accounts (SPEC.md): {@code demo@tripora.in / Demo@1234} (USER) and
 * {@code admin@tripora.in / Admin@1234} (ADMIN). Passwords are BCrypt-hashed
 * with the application's {@link PasswordEncoder} at seed time.</p>
 */
@Component
public class SeedService implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedService.class);

    /** Base date for DB flight departures (mirrors V5__flights.sql). */
    private static final LocalDate FLIGHT_BASE_DATE = LocalDate.of(2026, 12, 15);

    /** Coach capacity per travel class (mirrors V3__trains.sql). */
    private static final Map<String, Integer> CLASS_CAPACITY = Map.of(
            "1A", 24, "2A", 48, "3A", 64, "CC", 78, "EC", 52, "SL", 72, "2S", 90);

    private static final Map<String, String> AIRLINE_CHECKIN_URLS = Map.of(
            "6E", "https://www.goindigo.in/check-in",
            "AI", "https://www.airindia.com/in/en/manage/check-in.html",
            "SG", "https://www.spicejet.com/web-check-in",
            "QP", "https://www.akasaair.com/check-in",
            "I5", "https://www.airindiaexpress.com/check-in",
            "UK", "https://www.airindia.com/in/en/manage/check-in.html");

    private final ObjectMapper objectMapper;
    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;
    private final StationRepository stationRepository;
    private final TrainRepository trainRepository;
    private final TrainStopRepository trainStopRepository;
    private final TrainClassFareRepository fareRepository;
    private final AirportRepository airportRepository;
    private final AirlineRepository airlineRepository;
    private final FlightRepository flightRepository;
    private final FlightFareRepository flightFareRepository;
    private final RestaurantRepository restaurantRepository;
    private final MenuItemRepository menuItemRepository;

    public SeedService(ObjectMapper objectMapper,
                       PasswordEncoder passwordEncoder,
                       UserRepository userRepository,
                       StationRepository stationRepository,
                       TrainRepository trainRepository,
                       TrainStopRepository trainStopRepository,
                       TrainClassFareRepository fareRepository,
                       AirportRepository airportRepository,
                       AirlineRepository airlineRepository,
                       FlightRepository flightRepository,
                       FlightFareRepository flightFareRepository,
                       RestaurantRepository restaurantRepository,
                       MenuItemRepository menuItemRepository) {
        this.objectMapper = objectMapper;
        this.passwordEncoder = passwordEncoder;
        this.userRepository = userRepository;
        this.stationRepository = stationRepository;
        this.trainRepository = trainRepository;
        this.trainStopRepository = trainStopRepository;
        this.fareRepository = fareRepository;
        this.airportRepository = airportRepository;
        this.airlineRepository = airlineRepository;
        this.flightRepository = flightRepository;
        this.flightFareRepository = flightFareRepository;
        this.restaurantRepository = restaurantRepository;
        this.menuItemRepository = menuItemRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedUsers();
        seedStationsAndTrains();
        seedAirportsAndFlights();
        seedRestaurants();
    }

    // ------------------------------------------------------------------
    // Users
    // ------------------------------------------------------------------

    private void seedUsers() {
        seedUser("Demo Traveller", "demo@tripora.in", "Demo@1234", Role.USER);
        seedUser("Tripora Admin", "admin@tripora.in", "Admin@1234", Role.ADMIN);
    }

    private void seedUser(String name, String email, String rawPassword, Role role) {
        if (userRepository.findByEmail(email).isPresent()) {
            return;
        }
        User user = new User(name, email, passwordEncoder.encode(rawPassword), role);
        user.setEmailVerified(true);
        userRepository.save(user);
        log.info("Seeded demo user {}", email);
    }

    // ------------------------------------------------------------------
    // Stations + trains
    // ------------------------------------------------------------------

    private void seedStationsAndTrains() {
        try {
            if (stationRepository.count() > 0) {
                return; // Flyway (V3) already seeded the timetable.
            }
            JsonNode stations = readJson("seed/stations.json");
            for (JsonNode s : stations) {
                stationRepository.save(new Station(
                        s.path("code").asText(),
                        s.path("name").asText(),
                        s.path("city").asText(),
                        s.path("state").asText(null),
                        s.hasNonNull("latitude") ? s.path("latitude").asDouble() : null,
                        s.hasNonNull("longitude") ? s.path("longitude").asDouble() : null));
            }
            log.info("Seeded {} stations", stations.size());

            JsonNode trains = readJson("seed/trains.json");
            for (JsonNode t : trains) {
                String number = t.path("number").asText();
                if (trainRepository.existsByNumber(number)) {
                    continue;
                }
                List<String> days = new ArrayList<>();
                t.path("runsOn").forEach(d -> days.add(d.asText()));
                Train train = new Train(
                        number,
                        t.path("name").asText(),
                        t.path("fromCode").asText(),
                        t.path("toCode").asText(),
                        LocalTime.parse(t.path("departTime").asText()),
                        LocalTime.parse(t.path("arriveTime").asText()),
                        t.path("durationMin").asInt(),
                        String.join(",", days),
                        trainTypeFor(t.path("name").asText()),
                        true);
                train = trainRepository.save(train);

                int seq = 0;
                for (JsonNode stop : t.path("stops")) {
                    seq++;
                    trainStopRepository.save(new TrainStop(
                            train,
                            stop.path("stationCode").asText(),
                            seq,
                            stop.hasNonNull("arrivalTime")
                                    ? LocalTime.parse(stop.path("arrivalTime").asText()) : null,
                            stop.hasNonNull("departureTime")
                                    ? LocalTime.parse(stop.path("departureTime").asText()) : null,
                            stop.path("haltMinutes").asInt(0),
                            Math.max(0, stop.path("day").asInt(1) - 1),
                            stop.path("distanceKm").asInt(0)));
                }

                // The JSON carries per-class seatsLeft (availability), not
                // capacity — capacity comes from the class table below, so the
                // mock availability provider never sees a zero seat count.
                var classes = t.path("classes");
                var fieldNames = classes.fieldNames();
                while (fieldNames.hasNext()) {
                    String travelClass = fieldNames.next();
                    JsonNode cls = classes.path(travelClass);
                    fareRepository.save(new TrainClassFare(
                            train,
                            travelClass,
                            BigDecimal.valueOf(cls.path("fare").asLong()),
                            CLASS_CAPACITY.getOrDefault(travelClass, 48)));
                }
            }
            log.info("Seeded {} trains", trains.size());
        } catch (Exception e) {
            log.error("Train seed failed — train search/booking will be empty", e);
        }
    }

    private static String trainTypeFor(String name) {
        String upper = name.toUpperCase();
        if (upper.contains("RAJDHANI")) {
            return "RAJDHANI";
        }
        if (upper.contains("SHATABDI")) {
            return "SHATABDI";
        }
        if (upper.contains("VANDE BHARAT")) {
            return "VANDE_BHARAT";
        }
        return "EXPRESS";
    }

    // ------------------------------------------------------------------
    // Airports + flights
    // ------------------------------------------------------------------

    private void seedAirportsAndFlights() {
        try {
            if (airportRepository.count() > 0) {
                return; // Flyway (V5) already seeded airports/flights.
            }
            JsonNode airports = readJson("seed/airports.json");
            for (JsonNode a : airports) {
                com.tripora.flight.entity.Airport airport =
                        new com.tripora.flight.entity.Airport(
                                a.path("code").asText(),
                                a.path("city").asText(),
                                a.path("name").asText(),
                                a.path("state").asText(null));
                airportRepository.save(airport);
            }
            log.info("Seeded {} airports", airports.size());

            JsonNode flights = readJson("seed/flights.json");
            for (JsonNode f : flights) {
                String airlineCode = f.path("airlineCode").asText();
                airlineRepository.findById(airlineCode).orElseGet(() ->
                        airlineRepository.save(new Airline(
                                airlineCode,
                                f.path("airline").asText(),
                                AIRLINE_CHECKIN_URLS.get(airlineCode))));

                // JSON numbers are "6E-2341"; the DB/mock convention is "6E 2341".
                String flightNumber = f.path("number").asText().replace('-', ' ');
                BigDecimal basePrice = basePriceOf(f);
                LocalTime depart = LocalTime.parse(f.path("depart").asText());
                LocalTime arrive = LocalTime.parse(f.path("arrive").asText());
                Flight flight = new Flight();
                flight.setFlightNumber(flightNumber);
                flight.setAirlineCode(airlineCode);
                flight.setOriginCode(f.path("fromCode").asText());
                flight.setDestinationCode(f.path("toCode").asText());
                flight.setDepartureTime(FLIGHT_BASE_DATE.atTime(depart));
                flight.setArrivalTime(arrive.isAfter(depart)
                        ? FLIGHT_BASE_DATE.atTime(arrive)
                        : FLIGHT_BASE_DATE.plusDays(1).atTime(arrive));
                flight.setDurationMinutes(f.path("durationMin").asInt());
                flight.setStops(f.path("stops").asInt(0));
                flight.setAircraft(f.path("aircraft").asText(null));
                flight.setBasePrice(basePrice);
                flight.setActive(true);
                flight = flightRepository.save(flight);

                // Fare families mirror V5: VALUE = base, CLASSIC = +25%,
                // FLEX = +60%.
                flightFareRepository.save(new FlightFare(flight.getId(), FareFamily.VALUE,
                        7, 15, BigDecimal.valueOf(3500), BigDecimal.valueOf(3000),
                        false, false, basePrice));
                flightFareRepository.save(new FlightFare(flight.getId(), FareFamily.CLASSIC,
                        7, 20, BigDecimal.valueOf(2500), BigDecimal.valueOf(2000),
                        true, false, markup(basePrice, 1.25)));
                flightFareRepository.save(new FlightFare(flight.getId(), FareFamily.FLEX,
                        7, 25, BigDecimal.valueOf(500), BigDecimal.ZERO,
                        true, true, markup(basePrice, 1.60)));
            }
            log.info("Seeded {} flights", flights.size());
        } catch (Exception e) {
            log.error("Flight seed failed — airport/flight DB lookups will be empty", e);
        }
    }

    /** ECONOMY fare is the base price; falls back to the cheapest cabin fare. */
    private static BigDecimal basePriceOf(JsonNode flight) {
        JsonNode cabins = flight.path("cabinFares");
        if (cabins.hasNonNull("ECONOMY")) {
            return BigDecimal.valueOf(cabins.path("ECONOMY").path("fare").asLong());
        }
        long min = Long.MAX_VALUE;
        var it = cabins.fields();
        while (it.hasNext()) {
            min = Math.min(min, it.next().getValue().path("fare").asLong(Long.MAX_VALUE));
        }
        return min == Long.MAX_VALUE ? BigDecimal.ZERO : BigDecimal.valueOf(min);
    }

    private static BigDecimal markup(BigDecimal base, double factor) {
        return base.multiply(BigDecimal.valueOf(factor)).setScale(0, RoundingMode.HALF_UP);
    }

    // ------------------------------------------------------------------
    // Restaurants
    // ------------------------------------------------------------------

    private void seedRestaurants() {
        try {
            if (restaurantRepository.count() > 0) {
                return; // Flyway (V7) already seeded restaurants.
            }
            JsonNode restaurants = readJson("seed/restaurants.json");
            for (JsonNode r : restaurants) {
                Restaurant restaurant = new Restaurant(
                        r.path("stationCode").asText(),
                        r.path("name").asText(),
                        r.path("cuisine").asText(),
                        "veg".equalsIgnoreCase(r.path("veg").asText()),
                        BigDecimal.valueOf(r.path("rating").asDouble(0)),
                        "DEMO-FSSAI-" + r.path("id").asText(),
                        BigDecimal.valueOf(25),
                        BigDecimal.valueOf(r.path("minOrder").asLong(0)));
                restaurant = restaurantRepository.save(restaurant);
                for (JsonNode item : r.path("menu")) {
                    menuItemRepository.save(new MenuItem(
                            restaurant,
                            item.path("name").asText(),
                            item.path("description").asText(null),
                            BigDecimal.valueOf(item.path("price").asLong()),
                            item.path("veg").asBoolean(true),
                            item.path("category").asText("MAIN_COURSE")));
                }
            }
            log.info("Seeded {} restaurants", restaurants.size());
        } catch (Exception e) {
            log.error("Restaurant seed failed — food listings will be empty", e);
        }
    }

    // ------------------------------------------------------------------
    // Helpers
    // ------------------------------------------------------------------

    private JsonNode readJson(String classpathLocation) throws Exception {
        try (InputStream in = new ClassPathResource(classpathLocation).getInputStream()) {
            return objectMapper.readTree(in);
        }
    }
}
