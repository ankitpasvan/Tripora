package com.tripora.flight.repository;

import com.tripora.flight.entity.Airport;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AirportRepository extends JpaRepository<Airport, String> {

    List<Airport> findByCityContainingIgnoreCaseOrNameContainingIgnoreCaseOrCodeContainingIgnoreCase(
            String city, String name, String code);
}
