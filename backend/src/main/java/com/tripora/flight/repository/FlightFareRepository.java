package com.tripora.flight.repository;

import com.tripora.flight.entity.FareFamily;
import com.tripora.flight.entity.FlightFare;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FlightFareRepository extends JpaRepository<FlightFare, Long> {

    List<FlightFare> findByFlightIdOrderByPriceAsc(Long flightId);

    Optional<FlightFare> findByFlightIdAndFamily(Long flightId, FareFamily family);
}
