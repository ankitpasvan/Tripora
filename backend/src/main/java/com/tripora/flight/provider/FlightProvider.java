package com.tripora.flight.provider;

import com.tripora.flight.dto.FlightDto;
import com.tripora.flight.dto.FlightSearchRequest;
import java.util.List;

/**
 * Flight search provider. Implementations: {@link MockFlightProvider} (seeded
 * demo data, default) and {@link DuffelProvider} (real Duffel API, test or
 * live mode depending on the key). The service layer never talks to a
 * provider directly except through this interface.
 */
public interface FlightProvider {

    /** "MOCK" | "DUFFEL_TEST" | "DUFFEL_LIVE". */
    String getName();

    /** True when the results must be labelled DEMO (mock, or Duffel test). */
    boolean isDemo();

    List<FlightDto> search(FlightSearchRequest request);
}
