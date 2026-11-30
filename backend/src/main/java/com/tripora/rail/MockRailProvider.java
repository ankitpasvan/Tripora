package com.tripora.rail;

import com.tripora.train.entity.Train;
import com.tripora.train.entity.TrainClassFare;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * Deterministic demo rail provider (the default).
 *
 * <p>Availability, waitlist numbers, confirmation chances and delays are
 * derived from a stable hash of train + date + class, so the same query
 * always returns the same answer — demo data that behaves like a real
 * timetable instead of random numbers. Nothing here is a live position,
 * a real berth allocation or a real PNR.</p>
 *
 * <p>Every result carries {@code demo=true} and {@code provider="MOCK"} so
 * the frontend can (and must) badge it as demo.</p>
 */
@Component
@Primary
public class MockRailProvider implements TrainProvider {

    public static final String PROVIDER_NAME = "MOCK";

    @Override
    public Availability checkAvailability(Train train, TrainClassFare fare, LocalDate journeyDate) {
        int hash = stableHash(train.getNumber() + "|" + journeyDate + "|" + fare.getTravelClass());
        int bucket = Math.floorMod(hash, 100);
        int totalSeats = fare.getTotalSeats();

        if (bucket < 55) {
            // Seats available: 1..totalSeats, weighted toward small counts.
            int available = 1 + Math.floorMod(hash / 100, totalSeats);
            return new Availability("AVL", available, null, null, 100,
                    fare.getFare(), true, PROVIDER_NAME);
        }
        if (bucket < 75) {
            // RAC: likely to confirm.
            int racNumber = 1 + Math.floorMod(hash / 100, 20);
            int chance = 60 + Math.floorMod(hash / 1000, 36); // 60–95%
            return new Availability("RAC", 0, null, racNumber, chance,
                    fare.getFare(), true, PROVIDER_NAME);
        }
        // Waitlisted: confirmation chance falls as the waitlist grows.
        int waitlistNumber = 1 + Math.floorMod(hash / 100, 60);
        int chance = Math.max(5, 85 - waitlistNumber);
        return new Availability("WL", 0, waitlistNumber, null, chance,
                fare.getFare(), true, PROVIDER_NAME);
    }

    @Override
    public int delayMinutes(Train train, LocalDate journeyDate) {
        int hash = stableHash("DELAY|" + train.getNumber() + "|" + journeyDate);
        int bucket = Math.floorMod(hash, 100);
        if (bucket < 60) {
            return 0; // on time most days
        }
        if (bucket < 85) {
            return 5 + Math.floorMod(hash / 100, 16); // 5–20 min
        }
        return 21 + Math.floorMod(hash / 100, 25); // 21–45 min
    }

    @Override
    public String providerName() {
        return PROVIDER_NAME;
    }

    @Override
    public boolean isDemo() {
        return true;
    }

    /**
     * Stable hash: {@link String#hashCode()} is specified to be deterministic
     * across JVM runs for the same string, unlike {@link Object#hashCode()}.
     */
    static int stableHash(String input) {
        return input.hashCode();
    }
}
