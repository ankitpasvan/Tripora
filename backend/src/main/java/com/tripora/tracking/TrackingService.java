package com.tripora.tracking;

import com.tripora.common.ResourceNotFoundException;
import com.tripora.rail.TrainProvider;
import com.tripora.tracking.dto.LiveStatusDto;
import com.tripora.train.entity.Train;
import com.tripora.train.entity.TrainStop;
import com.tripora.train.repository.StationRepository;
import com.tripora.train.repository.TrainRepository;
import com.tripora.train.repository.TrainStopRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Live train tracking — SIMULATED from the seeded schedule.
 *
 * <p>There is no public NTES/IRCTC live-status API, so Tripora cannot show
 * real GPS positions today. This service interpolates a position from the
 * timetable and a deterministic delay estimate, and labels it demo. When a
 * real provider is integrated, only this service (and the provider) change —
 * the API shape stays the same.</p>
 */
@Service
@Transactional(readOnly = true)
public class TrackingService {

    public static final String DISCLAIMER =
            "Demo: simulated position from the timetable and a delay estimate — "
                    + "not real GPS data. Check NTES / IRCTC for live running status.";

    private final TrainRepository trainRepository;
    private final TrainStopRepository trainStopRepository;
    private final StationRepository stationRepository;
    private final TrainProvider trainProvider;

    public TrackingService(TrainRepository trainRepository,
                           TrainStopRepository trainStopRepository,
                           StationRepository stationRepository,
                           TrainProvider trainProvider) {
        this.trainRepository = trainRepository;
        this.trainStopRepository = trainStopRepository;
        this.stationRepository = stationRepository;
        this.trainProvider = trainProvider;
    }

    public LiveStatusDto getLiveStatus(String trainNumber, LocalDate date) {
        Train train = trainRepository.findByNumber(trainNumber.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Train not found: " + trainNumber));
        LocalDate journeyDate = date != null ? date : LocalDate.now();
        List<TrainStop> stops = trainStopRepository.findByTrainIdOrderBySequenceNumberAsc(train.getId());
        if (stops.isEmpty()) {
            throw new ResourceNotFoundException(
                    "No timetable stops found for train " + trainNumber);
        }
        int delay = trainProvider.delayMinutes(train, journeyDate);

        LocalDateTime departure = journeyDate.atTime(train.getDepartureTime());
        TrainStop lastStop = stops.get(stops.size() - 1);
        LocalDateTime arrival = journeyDate.plusDays(lastStop.getDayOffset())
                .atTime(train.getArrivalTime());
        LocalDateTime delayedArrival = arrival.plusMinutes(delay);
        LocalDateTime now = LocalDateTime.now();

        if (now.isBefore(departure)) {
            TrainStop firstNext = stops.size() > 1 ? stops.get(1) : lastStop;
            return new LiveStatusDto(
                    train.getNumber(), train.getName(), journeyDate,
                    "SCHEDULED",
                    train.getSourceCode(), stationName(train.getSourceCode()),
                    firstNext.getStationCode(), stationName(firstNext.getStationCode()),
                    departure.plusMinutes(delay).toString(),
                    delay, null, 0,
                    LocalDateTime.now().toString(),
                    true, trainProvider.providerName(), DISCLAIMER);
        }

        if (!now.isBefore(delayedArrival)) {
            return new LiveStatusDto(
                    train.getNumber(), train.getName(), journeyDate,
                    "ARRIVED",
                    train.getDestinationCode(), stationName(train.getDestinationCode()),
                    null, null, null,
                    delay, platformFor(train, journeyDate, train.getDestinationCode()), 100,
                    LocalDateTime.now().toString(),
                    true, trainProvider.providerName(), DISCLAIMER);
        }

        // RUNNING: current stop = last stop whose delayed departure is past.
        TrainStop current = stops.get(0);
        TrainStop next = null;
        for (int i = 0; i < stops.size(); i++) {
            TrainStop stop = stops.get(i);
            LocalDateTime stopDeparture = delayedTime(stop, true, journeyDate, delay);
            if (stopDeparture != null && !now.isBefore(stopDeparture)) {
                current = stop;
                next = i + 1 < stops.size() ? stops.get(i + 1) : null;
            } else {
                break;
            }
        }
        String etaNext = null;
        if (next != null) {
            LocalDateTime nextArrival = delayedTime(next, false, journeyDate, delay);
            etaNext = nextArrival != null ? nextArrival.toString() : null;
        }
        long totalMinutes = Duration.between(departure, delayedArrival).toMinutes();
        long elapsedMinutes = Duration.between(departure, now).toMinutes();
        int progress = totalMinutes > 0
                ? (int) Math.min(100, Math.max(0, elapsedMinutes * 100 / totalMinutes))
                : 0;

        return new LiveStatusDto(
                train.getNumber(), train.getName(), journeyDate,
                "RUNNING",
                current.getStationCode(), stationName(current.getStationCode()),
                next != null ? next.getStationCode() : null,
                next != null ? stationName(next.getStationCode()) : null,
                etaNext,
                delay, platformFor(train, journeyDate, current.getStationCode()), progress,
                LocalDateTime.now().toString(),
                true, trainProvider.providerName(), DISCLAIMER);
    }

    /**
     * Delayed arrival ({@code departure=false}) or departure ({@code true})
     * of a stop on the journey date. Null when the stop has no such time
     * (origin has no arrival, destination has no departure).
     */
    private LocalDateTime delayedTime(TrainStop stop, boolean departure,
                                      LocalDate journeyDate, int delayMinutes) {
        var time = departure ? stop.getDepartureTime() : stop.getArrivalTime();
        if (time == null) {
            return null;
        }
        return journeyDate.plusDays(stop.getDayOffset()).atTime(time).plusMinutes(delayMinutes);
    }

    private String stationName(String code) {
        return stationRepository.findByCode(code)
                .map(s -> s.getName()).orElse(code);
    }

    /** Deterministic demo platform (1–12) for a station on a journey. */
    private String platformFor(Train train, LocalDate date, String stationCode) {
        int hash = Math.abs((train.getNumber() + "|" + date + "|" + stationCode).hashCode());
        return String.valueOf(1 + hash % 12);
    }
}
