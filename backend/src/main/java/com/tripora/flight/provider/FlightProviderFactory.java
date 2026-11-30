package com.tripora.flight.provider;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Chooses the active flight provider.
 *
 * <ul>
 *   <li>{@code DUFFEL_API_KEY} set (env or {@code duffel.api.key} property)
 *       → {@link DuffelProvider}. A {@code duffel_test_} key means test mode
 *       (synthetic Duffel Airways data, demo). A {@code duffel_live_} key is
 *       only honoured when {@code duffel.live.enabled=true} is also set —
 *       live booking needs Duffel verification + a funded balance, a
 *       business step, so it can never be switched on by accident.</li>
 *   <li>Otherwise → {@link MockFlightProvider} (seeded demo data).</li>
 * </ul>
 */
@Component
public class FlightProviderFactory {

    private final FlightProvider mockProvider;
    private final String duffelApiKey;
    private final boolean duffelLiveEnabled;

    public FlightProviderFactory(
            MockFlightProvider mockProvider,
            @Value("${duffel.api.key:${DUFFEL_API_KEY:}}") String duffelApiKey,
            @Value("${duffel.live.enabled:false}") boolean duffelLiveEnabled) {
        this.mockProvider = mockProvider;
        this.duffelApiKey = duffelApiKey == null ? "" : duffelApiKey.trim();
        this.duffelLiveEnabled = duffelLiveEnabled;
    }

    public FlightProvider getProvider() {
        if (duffelApiKey.isEmpty()) {
            return mockProvider;
        }
        if (duffelApiKey.startsWith("duffel_live_") && !duffelLiveEnabled) {
            // Live key present but live mode not explicitly enabled: stay on mock.
            return mockProvider;
        }
        return new DuffelProvider(duffelApiKey);
    }
}
