package com.tripora.food;

import java.util.List;
import org.springframework.stereotype.Service;

/**
 * Stub for a future IRCTC-authorised e-catering partner integration.
 *
 * <p>There is no public IRCTC e-catering API. Real food ordering requires
 * becoming, or contracting with, an IRCTC-authorised aggregator/vendor — a
 * commercial/FSSAI/partnership process, not a signup key. This bean is
 * intentionally NOT primary and throws on every call until that integration
 * is configured. Never present RailRestro as a partner: IRCTC lists it as
 * unauthorised.
 */
@Service("ecateringPartnerProvider")
public class EcateringPartnerProvider implements FoodProvider {

    public static final String NOT_CONFIGURED =
            "IRCTC e-catering partner integration not configured";

    @Override
    public String providerName() {
        return "EcateringPartnerProvider (not configured)";
    }

    @Override
    public boolean isPartnerConfigured() {
        return false;
    }

    @Override
    public List<StationDto> eligibleStations(String pnr) {
        throw new UnsupportedOperationException(NOT_CONFIGURED);
    }
}
