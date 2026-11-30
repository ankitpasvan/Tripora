package com.tripora.rail;

import com.tripora.train.entity.Train;
import com.tripora.train.entity.TrainClassFare;

import java.time.LocalDate;

/**
 * Rail data provider adapter. All train search, availability and delay data
 * flows through this interface so the demo provider can be swapped for a
 * real IRCTC partner integration without touching controllers or services.
 *
 * <p>Implementations must be explicit about demo data: {@link #isDemo()}
 * is true for seeded/demo data and {@link Availability#demo()} is carried
 * through every API response.</p>
 */
public interface TrainProvider {

    /** Availability of one class on one train for one journey date. */
    Availability checkAvailability(Train train, TrainClassFare fare, LocalDate journeyDate);

    /**
     * Expected delay in minutes for a train on a date (demo providers return
     * a deterministic estimate; real providers return live data).
     */
    int delayMinutes(Train train, LocalDate journeyDate);

    /** Provider identifier, e.g. {@code "MOCK"} or {@code "IRCTC_PARTNER"}. */
    String providerName();

    /** True when this provider serves seeded/demo data, not live railway data. */
    boolean isDemo();
}
