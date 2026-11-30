package com.tripora.flight.repository;

import com.tripora.flight.entity.Flight;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FlightRepository extends JpaRepository<Flight, Long> {

    List<Flight> findByOriginCodeAndDestinationCodeAndDepartureTimeBetweenAndActiveTrue(
            String originCode, String destinationCode,
            LocalDateTime from, LocalDateTime to);

    List<Flight> findByActiveTrue();
}
