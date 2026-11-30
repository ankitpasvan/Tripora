package com.tripora.food;

import java.util.List;

/**
 * Adapter for railway food ordering.
 *
 * <p>There is no public IRCTC e-catering API. The default implementation is
 * {@link MockFoodProvider} (seeded demo data, clearly labelled demo).
 * {@link EcateringPartnerProvider} is the disabled stub that a future
 * IRCTC-authorised aggregator integration will implement once a commercial
 * partnership exists. Never present RailRestro as a partner — IRCTC lists
 * it as unauthorised.
 */
public interface FoodProvider {

    /** Human-readable provider name, e.g. "MockFoodProvider (demo)". */
    String providerName();

    /** True only when a real authorised partner integration is configured. */
    boolean isPartnerConfigured();

    /**
     * Stations where food can be delivered for the given 10-digit PNR.
     *
     * @throws IllegalArgumentException if the PNR is not a 10-digit number
     */
    List<StationDto> eligibleStations(String pnr);
}
