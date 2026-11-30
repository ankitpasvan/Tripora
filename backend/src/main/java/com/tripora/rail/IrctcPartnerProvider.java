package com.tripora.rail;

import com.tripora.train.entity.Train;
import com.tripora.train.entity.TrainClassFare;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

/**
 * IRCTC partner provider — DISABLED by default.
 *
 * <p>Real IRCTC train booking/search is only available to authorised
 * Principal Service Providers under IRCTC's B2B Web Services scheme
 * (registered company, commercial agreement, security deposit, rolling
 * deposit). Tripora has no such agreement, so this provider is a stub:
 * every call fails fast with a clear message instead of silently serving
 * fake "live" data.</p>
 *
 * <p>To go live: implement these methods against the partner API, wire the
 * partner credentials from environment variables (never in code), and make
 * this bean {@code @Primary} instead of {@link MockRailProvider}.</p>
 */
@Component
public class IrctcPartnerProvider implements TrainProvider {

    public static final String PROVIDER_NAME = "IRCTC_PARTNER";

    private static final String NOT_CONFIGURED =
            "IRCTC partner integration requires PSP approval — not configured";

    @Override
    public Availability checkAvailability(Train train, TrainClassFare fare, LocalDate journeyDate) {
        throw new UnsupportedOperationException(NOT_CONFIGURED);
    }

    @Override
    public int delayMinutes(Train train, LocalDate journeyDate) {
        throw new UnsupportedOperationException(NOT_CONFIGURED);
    }

    @Override
    public String providerName() {
        return PROVIDER_NAME;
    }

    @Override
    public boolean isDemo() {
        return false;
    }
}
