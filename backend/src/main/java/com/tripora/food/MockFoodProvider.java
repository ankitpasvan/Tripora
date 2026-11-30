package com.tripora.food;

import java.util.List;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

/**
 * Demo food provider. Returns a fixed, deterministic demo route
 * (New Delhi → Etawah → Jhansi → Bhopal → Kanpur → Chennai) with seeded
 * restaurants in the database. No real food is ordered or delivered and no
 * real PNR is looked up — the PNR is only format-validated.
 *
 * <p>Demo PNRs are any 10-digit number. Stations are returned for every
 * valid PNR so the demo flow (PNR → stations → restaurants → order) can be
 * exercised end to end.
 */
@Service
@Primary
public class MockFoodProvider implements FoodProvider {

    /** Fixed demo route with scheduled arrival offsets from New Delhi. */
    static final List<StationDto> DEMO_ROUTE = List.of(
            new StationDto("NDLS", "New Delhi", 0, 15, true),
            new StationDto("ETW", "Etawah Junction", 210, 2, true),
            new StationDto("JHS", "Jhansi Junction", 330, 5, true),
            new StationDto("BPL", "Bhopal Junction", 480, 5, true),
            new StationDto("CNB", "Kanpur Central", 600, 5, true),
            new StationDto("MAS", "Chennai Central", 1320, 10, true));

    @Override
    public String providerName() {
        return "MockFoodProvider (demo — no real delivery)";
    }

    @Override
    public boolean isPartnerConfigured() {
        return false;
    }

    @Override
    public List<StationDto> eligibleStations(String pnr) {
        if (pnr == null || !pnr.matches("\\d{10}")) {
            throw new IllegalArgumentException("PNR must be a 10-digit number");
        }
        return DEMO_ROUTE;
    }
}
