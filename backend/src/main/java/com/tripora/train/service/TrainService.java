package com.tripora.train.service;

import com.tripora.common.BadRequestException;
import com.tripora.common.ResourceNotFoundException;
import com.tripora.rail.Availability;
import com.tripora.rail.TrainProvider;
import com.tripora.train.dto.AvailabilityDto;
import com.tripora.train.dto.StationDto;
import com.tripora.train.dto.TrainDetailDto;
import com.tripora.train.dto.TrainStopDto;
import com.tripora.train.dto.TrainSummaryDto;
import com.tripora.train.entity.Station;
import com.tripora.train.entity.Train;
import com.tripora.train.entity.TrainClassFare;
import com.tripora.train.entity.TrainStop;
import com.tripora.train.entity.TravelClass;
import com.tripora.train.repository.StationRepository;
import com.tripora.train.repository.TrainClassFareRepository;
import com.tripora.train.repository.TrainRepository;
import com.tripora.train.repository.TrainStopRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Train search, detail and availability. All reads are public (no auth) and
 * all data is demo data served by the configured {@link TrainProvider}.
 */
@Service
@Transactional(readOnly = true)
public class TrainService {

    private final StationRepository stationRepository;
    private final TrainRepository trainRepository;
    private final TrainStopRepository trainStopRepository;
    private final TrainClassFareRepository fareRepository;
    private final TrainProvider trainProvider;

    public TrainService(StationRepository stationRepository,
                        TrainRepository trainRepository,
                        TrainStopRepository trainStopRepository,
                        TrainClassFareRepository fareRepository,
                        TrainProvider trainProvider) {
        this.stationRepository = stationRepository;
        this.trainRepository = trainRepository;
        this.trainStopRepository = trainStopRepository;
        this.fareRepository = fareRepository;
        this.trainProvider = trainProvider;
    }

    /** Station autocomplete: matches code, name or city (case-insensitive). */
    public List<StationDto> searchStations(String query) {
        List<Station> stations;
        if (query == null || query.isBlank()) {
            stations = stationRepository.findAll().stream()
                    .sorted(Comparator.comparing(Station::getCode))
                    .toList();
        } else {
            stations = stationRepository.search(query.trim());
        }
        return stations.stream().map(StationDto::from).toList();
    }

    /**
     * Search trains between two station codes on a date. Only trains that
     * run on that weekday are returned, ordered by departure time.
     * Availability + fare are shown inline per class (ixigo-style) — never
     * hidden behind a second call.
     */
    public List<TrainSummaryDto> searchTrains(String from, String to,
                                              LocalDate date, String travelClass) {
        Station source = requireStation(from, "From");
        Station destination = requireStation(to, "To");
        if (source.getCode().equalsIgnoreCase(destination.getCode())) {
            throw new BadRequestException("From and To stations must be different");
        }
        if (date == null) {
            throw new BadRequestException("Journey date is required");
        }
        if (date.isBefore(LocalDate.now())) {
            throw new BadRequestException("Journey date must be today or in the future");
        }
        if (travelClass != null && !travelClass.isBlank()
                && !TravelClass.isValid(travelClass)) {
            throw new BadRequestException("Invalid travel class: " + travelClass);
        }

        String day = dayAbbreviation(date.getDayOfWeek());
        return trainRepository
                .findBySourceCodeAndDestinationCode(
                        source.getCode().toUpperCase(), destination.getCode().toUpperCase())
                .stream()
                .filter(train -> train.runsOn(day))
                .sorted(Comparator.comparing(Train::getDepartureTime))
                .map(train -> toSummary(train, date, travelClass, source, destination))
                .toList();
    }

    /** Full train detail: route stops + per-class availability for a date. */
    public TrainDetailDto getTrainDetail(Long trainId, LocalDate date) {
        Train train = requireTrain(trainId);
        LocalDate journeyDate = date != null ? date : LocalDate.now();
        Station source = stationRepository.findByCode(train.getSourceCode()).orElse(null);
        Station destination = stationRepository.findByCode(train.getDestinationCode()).orElse(null);
        List<TrainStopDto> stops = stopsFor(train);
        List<AvailabilityDto> classes = availabilityFor(train, journeyDate, null);
        return new TrainDetailDto(
                train.getId(), train.getNumber(), train.getName(), train.getTrainType(),
                train.getSourceCode(), source != null ? source.getName() : train.getSourceCode(),
                train.getDestinationCode(),
                destination != null ? destination.getName() : train.getDestinationCode(),
                train.getDepartureTime().toString(), train.getArrivalTime().toString(),
                train.getDurationMinutes(), train.getRunningDays(),
                train.isPantryAvailable(), stops, classes,
                trainProvider.isDemo(), trainProvider.providerName());
    }

    public Train getTrainByNumber(String number) {
        return trainRepository.findByNumber(number.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Train not found: " + number));
    }

    /** Availability of one class (or all classes) on one train for a date. */
    public List<AvailabilityDto> getAvailability(Long trainId, LocalDate date, String travelClass) {
        Train train = requireTrain(trainId);
        if (date == null) {
            throw new BadRequestException("Journey date is required");
        }
        if (date.isBefore(LocalDate.now())) {
            throw new BadRequestException("Journey date must be today or in the future");
        }
        if (travelClass != null && !travelClass.isBlank()
                && !TravelClass.isValid(travelClass)) {
            throw new BadRequestException("Invalid travel class: " + travelClass);
        }
        return availabilityFor(train, date, travelClass);
    }

    // ------------------------------------------------------------------
    // Internals
    // ------------------------------------------------------------------

    private TrainSummaryDto toSummary(Train train, LocalDate date, String travelClass,
                                      Station source, Station destination) {
        return new TrainSummaryDto(
                train.getId(), train.getNumber(), train.getName(), train.getTrainType(),
                train.getSourceCode(), source.getName(),
                train.getDestinationCode(), destination.getName(),
                train.getDepartureTime().toString(), train.getArrivalTime().toString(),
                train.getDurationMinutes(), train.getRunningDays(),
                train.isPantryAvailable(),
                availabilityFor(train, date, travelClass),
                trainProvider.isDemo(), trainProvider.providerName());
    }

    private List<AvailabilityDto> availabilityFor(Train train, LocalDate date, String travelClass) {
        List<TrainClassFare> fares = fareRepository.findByTrainId(train.getId());
        return fares.stream()
                .filter(fare -> travelClass == null || travelClass.isBlank()
                        || fare.getTravelClass().equalsIgnoreCase(travelClass.trim()))
                .sorted(Comparator.comparing(TrainClassFare::getTravelClass))
                .map(fare -> {
                    Availability availability =
                            trainProvider.checkAvailability(train, fare, date);
                    return AvailabilityDto.from(availability, fare.getTravelClass());
                })
                .toList();
    }

    private List<TrainStopDto> stopsFor(Train train) {
        List<TrainStop> stops = trainStopRepository.findByTrainIdOrderBySequenceNumberAsc(train.getId());
        Map<String, String> names = stationRepository.findAll().stream()
                .collect(Collectors.toMap(Station::getCode, Station::getName, (a, b) -> a));
        List<TrainStopDto> result = new ArrayList<>();
        for (TrainStop stop : stops) {
            result.add(new TrainStopDto(
                    stop.getStationCode(),
                    names.getOrDefault(stop.getStationCode(), stop.getStationCode()),
                    stop.getSequenceNumber(),
                    stop.getArrivalTime() != null ? stop.getArrivalTime().toString() : null,
                    stop.getDepartureTime() != null ? stop.getDepartureTime().toString() : null,
                    stop.getHaltMinutes(), stop.getDayOffset(), stop.getDistanceKm()));
        }
        return result;
    }

    private Station requireStation(String code, String label) {
        if (code == null || code.isBlank()) {
            throw new BadRequestException(label + " station code is required");
        }
        return stationRepository.findByCode(code.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Station not found: " + code));
    }

    private Train requireTrain(Long trainId) {
        return trainRepository.findById(trainId)
                .orElseThrow(() -> new ResourceNotFoundException("Train not found: " + trainId));
    }

    private static String dayAbbreviation(DayOfWeek day) {
        return switch (day) {
            case MONDAY -> "MON";
            case TUESDAY -> "TUE";
            case WEDNESDAY -> "WED";
            case THURSDAY -> "THU";
            case FRIDAY -> "FRI";
            case SATURDAY -> "SAT";
            case SUNDAY -> "SUN";
        };
    }
}
